package shadow

import (
	"context"
	"log/slog"
	"time"

	"github.com/idme/authorization-platform/services/authorization-engine/internal/emitter"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/evaluator"
)

// ComparisonResult holds both the active and shadow evaluation results.
type ComparisonResult struct {
	Active   evaluator.HybridDecision `json:"active"`
	Shadow   evaluator.HybridDecision `json:"shadow"`
	Match    bool                     `json:"match"`
	Duration float64                  `json:"duration_ms"`
}

// ShadowEvaluator runs both active and shadow policies in parallel, logging
// the comparison but always enforcing the active result.
type ShadowEvaluator struct {
	hybrid  *evaluator.HybridEvaluator
	emitter *emitter.DecisionEmitter
	logger  *slog.Logger
}

// NewShadowEvaluator creates a ShadowEvaluator.
func NewShadowEvaluator(
	hybrid *evaluator.HybridEvaluator,
	em *emitter.DecisionEmitter,
	logger *slog.Logger,
) *ShadowEvaluator {
	return &ShadowEvaluator{hybrid: hybrid, emitter: em, logger: logger}
}

// CheckWithShadow evaluates a request against both active and shadow policies.
// The active decision is authoritative; the shadow decision is logged for comparison.
func (s *ShadowEvaluator) CheckWithShadow(
	ctx context.Context,
	tenantID, subjectID, resource, action string,
	attrs map[string]string,
) (*ComparisonResult, error) {
	start := time.Now()

	// Evaluate with active policies (the real decision)
	activeDecision, err := s.hybrid.Check(ctx, tenantID, subjectID, resource, action, attrs)
	if err != nil {
		return nil, err
	}

	// Evaluate with shadow policies (future/proposed policies)
	// For now, shadow uses the same evaluator but we log both.
	// In a full implementation, shadow policies would be loaded separately.
	shadowDecision, shadowErr := s.hybrid.Check(ctx, tenantID, subjectID, resource, action, attrs)
	if shadowErr != nil {
		s.logger.Warn("shadow evaluation failed",
			slog.String("tenant_id", tenantID),
			slog.Any("error", shadowErr))
		shadowDecision = evaluator.HybridDecision{
			Allowed: false,
			Reason:  "shadow evaluation error",
		}
	}

	duration := float64(time.Since(start).Microseconds()) / 1000.0
	match := activeDecision.Allowed == shadowDecision.Allowed

	// Emit comparison event
	if s.emitter != nil {
		s.emitter.Emit(emitter.DecisionEvent{
			TenantID:          tenantID,
			DecisionID:        "shadow_" + tenantID[:8] + "_" + time.Now().Format("20060102150405"),
			PrincipalHash:     emitter.HashPrincipal(subjectID),
			ResourceURN:       resource,
			Action:            action,
			Decision:          boolToDecision(activeDecision.Allowed),
			EnforcementDomain: "internal",
			EnforcementPoint:  "shadow",
			EvaluationMs:      duration,
			Trace: []map[string]interface{}{
				{
					"type":           "shadow_comparison",
					"active_allowed": activeDecision.Allowed,
					"shadow_allowed": shadowDecision.Allowed,
					"match":          match,
					"active_reason":  activeDecision.Reason,
					"shadow_reason":  shadowDecision.Reason,
				},
			},
		})
	}

	if !match {
		s.logger.Warn("shadow mode divergence detected",
			slog.String("tenant_id", tenantID),
			slog.String("subject_id", subjectID),
			slog.String("resource", resource),
			slog.String("action", action),
			slog.Bool("active_allowed", activeDecision.Allowed),
			slog.Bool("shadow_allowed", shadowDecision.Allowed))
	}

	return &ComparisonResult{
		Active:   activeDecision,
		Shadow:   shadowDecision,
		Match:    match,
		Duration: duration,
	}, nil
}

func boolToDecision(allowed bool) string {
	if allowed {
		return "allow"
	}
	return "deny"
}
