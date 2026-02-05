package evaluator

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/idme/authorization-platform/services/authorization-engine/internal/abac"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/store"
)

// Evaluator performs RBAC authorization checks by loading a subject's
// permission set from the policy store and checking whether the requested
// resource:action pair is present.
type Evaluator struct {
	store  store.PolicyStore
	logger *slog.Logger
}

// New creates an Evaluator backed by the given PolicyStore.
func New(s store.PolicyStore, logger *slog.Logger) *Evaluator {
	return &Evaluator{store: s, logger: logger}
}

// Decision carries the result of a single authorization evaluation.
type Decision struct {
	Allowed       bool
	Reason        string
	EvaluatedAtMs int64
}

// Check evaluates whether the subject identified by subjectID holds a
// permission matching the requested resource and action within the given
// tenant.  The context map is reserved for future attribute-based extensions
// and is currently unused.
func (e *Evaluator) Check(ctx context.Context, tenantID, subjectID, resource, action string, attrCtx map[string]string) (Decision, error) {
	now := time.Now().UnixMilli()

	perms, err := e.store.GetPermissions(ctx, tenantID, subjectID)
	if err != nil {
		return Decision{
			Allowed:       false,
			Reason:        "error loading permissions",
			EvaluatedAtMs: now,
		}, fmt.Errorf("evaluator check: %w", err)
	}

	if len(perms) == 0 {
		e.logger.Debug("no permissions found",
			slog.String("tenant_id", tenantID),
			slog.String("subject_id", subjectID),
		)
		return Decision{
			Allowed:       false,
			Reason:        "no permissions assigned",
			EvaluatedAtMs: now,
		}, nil
	}

	for _, p := range perms {
		if matchPermission(p, resource, action) {
			return Decision{
				Allowed:       true,
				Reason:        fmt.Sprintf("matched permission %s:%s", p.Resource, p.Action),
				EvaluatedAtMs: now,
			}, nil
		}
	}

	return Decision{
		Allowed:       false,
		Reason:        fmt.Sprintf("no permission for %s:%s", resource, action),
		EvaluatedAtMs: now,
	}, nil
}

// matchPermission returns true when the stored permission covers the
// requested resource and action.  A wildcard ("*") in either field matches
// any value.
func matchPermission(p store.Permission, resource, action string) bool {
	resourceMatch := p.Resource == "*" || p.Resource == resource
	actionMatch := p.Action == "*" || p.Action == action
	return resourceMatch && actionMatch
}

// =========================================================================
// TraceStep records one step in a hybrid authorization evaluation trace.
// =========================================================================

// TraceStep represents a single step in the evaluation trace.
type TraceStep struct {
	Phase      string `json:"phase"`       // "rbac", "abac", "final"
	Allowed    bool   `json:"allowed"`
	Reason     string `json:"reason"`
	DurationUs int64  `json:"duration_us"` // microseconds
}

// HybridDecision carries the result of a hybrid RBAC+ABAC evaluation.
type HybridDecision struct {
	Allowed       bool        `json:"allowed"`
	Reason        string      `json:"reason"`
	Trace         []TraceStep `json:"trace"`
	EvaluatedAtMs int64       `json:"evaluated_at_ms"`
}

// =========================================================================
// HybridEvaluator wraps RBAC Evaluator + ABACEvaluator for combined checks.
// =========================================================================

// HybridEvaluator performs a two-phase authorization check: RBAC first
// (fast path), then ABAC if RBAC allows and attribute context is provided.
type HybridEvaluator struct {
	rbac   *Evaluator
	abac   *abac.ABACEvaluator
	logger *slog.Logger
}

// NewHybridEvaluator creates a hybrid evaluator wrapping RBAC and ABAC.
func NewHybridEvaluator(rbac *Evaluator, abacEval *abac.ABACEvaluator, logger *slog.Logger) *HybridEvaluator {
	return &HybridEvaluator{rbac: rbac, abac: abacEval, logger: logger}
}

// Check performs a hybrid RBAC+ABAC authorization check.
// Flow:
//  1. RBAC check (fast path) — deny immediately if no permission.
//  2. ABAC check — only if RBAC allows AND attribute context is non-empty.
func (h *HybridEvaluator) Check(ctx context.Context, tenantID, subjectID, resource, action string, attributes map[string]string) (HybridDecision, error) {
	now := time.Now().UnixMilli()
	trace := make([]TraceStep, 0, 3)

	// Phase 1: RBAC
	rbacStart := time.Now()
	rbacDecision, err := h.rbac.Check(ctx, tenantID, subjectID, resource, action, attributes)
	rbacDuration := time.Since(rbacStart)

	trace = append(trace, TraceStep{
		Phase:      "rbac",
		Allowed:    rbacDecision.Allowed,
		Reason:     rbacDecision.Reason,
		DurationUs: rbacDuration.Microseconds(),
	})

	if err != nil {
		trace = append(trace, TraceStep{
			Phase:   "final",
			Allowed: false,
			Reason:  "RBAC evaluation error",
		})
		return HybridDecision{
			Allowed:       false,
			Reason:        "RBAC evaluation error",
			Trace:         trace,
			EvaluatedAtMs: now,
		}, err
	}

	// If RBAC denies, deny immediately (fast path)
	if !rbacDecision.Allowed {
		trace = append(trace, TraceStep{
			Phase:   "final",
			Allowed: false,
			Reason:  "denied by RBAC",
		})
		return HybridDecision{
			Allowed:       false,
			Reason:        rbacDecision.Reason,
			Trace:         trace,
			EvaluatedAtMs: now,
		}, nil
	}

	// Phase 2: ABAC (only if attributes are provided)
	if len(attributes) == 0 {
		trace = append(trace, TraceStep{
			Phase:   "final",
			Allowed: true,
			Reason:  "allowed by RBAC, no ABAC attributes",
		})
		return HybridDecision{
			Allowed:       true,
			Reason:        rbacDecision.Reason,
			Trace:         trace,
			EvaluatedAtMs: now,
		}, nil
	}

	abacStart := time.Now()
	abacDecision, err := h.abac.Evaluate(ctx, tenantID, resource, action, attributes)
	abacDuration := time.Since(abacStart)

	trace = append(trace, TraceStep{
		Phase:      "abac",
		Allowed:    abacDecision.Allowed,
		Reason:     abacDecision.Reason,
		DurationUs: abacDuration.Microseconds(),
	})

	if err != nil {
		h.logger.Error("ABAC evaluation error, falling back to RBAC allow",
			slog.Any("error", err),
		)
		trace = append(trace, TraceStep{
			Phase:   "final",
			Allowed: true,
			Reason:  "ABAC error, falling back to RBAC allow",
		})
		return HybridDecision{
			Allowed:       true,
			Reason:        "ABAC error, falling back to RBAC allow",
			Trace:         trace,
			EvaluatedAtMs: now,
		}, nil
	}

	finalAllowed := abacDecision.Allowed
	finalReason := abacDecision.Reason
	if finalAllowed {
		finalReason = fmt.Sprintf("allowed by RBAC (%s) and ABAC (%s)", rbacDecision.Reason, abacDecision.Reason)
	} else {
		finalReason = fmt.Sprintf("RBAC allowed but ABAC denied: %s", abacDecision.Reason)
	}

	trace = append(trace, TraceStep{
		Phase:   "final",
		Allowed: finalAllowed,
		Reason:  finalReason,
	})

	return HybridDecision{
		Allowed:       finalAllowed,
		Reason:        finalReason,
		Trace:         trace,
		EvaluatedAtMs: now,
	}, nil
}

// CheckWithPermissionsAndPolicies runs a hybrid check using in-memory data
// (for simulation). No store lookups are performed.
func (h *HybridEvaluator) CheckWithPermissionsAndPolicies(
	perms []store.Permission,
	abacPolicies []abac.ABACPolicy,
	resource, action string,
	attributes map[string]string,
) HybridDecision {
	now := time.Now().UnixMilli()
	trace := make([]TraceStep, 0, 3)

	// Phase 1: RBAC (in-memory)
	rbacStart := time.Now()
	rbacAllowed := false
	rbacReason := fmt.Sprintf("no permission for %s:%s", resource, action)
	for _, p := range perms {
		if matchPermission(p, resource, action) {
			rbacAllowed = true
			rbacReason = fmt.Sprintf("matched permission %s:%s", p.Resource, p.Action)
			break
		}
	}
	rbacDuration := time.Since(rbacStart)

	trace = append(trace, TraceStep{
		Phase:      "rbac",
		Allowed:    rbacAllowed,
		Reason:     rbacReason,
		DurationUs: rbacDuration.Microseconds(),
	})

	if !rbacAllowed {
		trace = append(trace, TraceStep{Phase: "final", Allowed: false, Reason: "denied by RBAC"})
		return HybridDecision{Allowed: false, Reason: rbacReason, Trace: trace, EvaluatedAtMs: now}
	}

	// Phase 2: ABAC (in-memory)
	if len(attributes) == 0 || len(abacPolicies) == 0 {
		reason := "allowed by RBAC, no ABAC evaluation needed"
		trace = append(trace, TraceStep{Phase: "final", Allowed: true, Reason: reason})
		return HybridDecision{Allowed: true, Reason: reason, Trace: trace, EvaluatedAtMs: now}
	}

	abacStart := time.Now()
	abacEval := abac.NewABACEvaluator(nil)
	abacDecision := abacEval.EvaluateWithPolicies(abacPolicies, resource, action, attributes)
	abacDuration := time.Since(abacStart)

	trace = append(trace, TraceStep{
		Phase:      "abac",
		Allowed:    abacDecision.Allowed,
		Reason:     abacDecision.Reason,
		DurationUs: abacDuration.Microseconds(),
	})

	finalAllowed := abacDecision.Allowed
	finalReason := abacDecision.Reason
	if finalAllowed {
		finalReason = "allowed by RBAC and ABAC"
	}

	trace = append(trace, TraceStep{Phase: "final", Allowed: finalAllowed, Reason: finalReason})
	return HybridDecision{Allowed: finalAllowed, Reason: finalReason, Trace: trace, EvaluatedAtMs: now}
}
