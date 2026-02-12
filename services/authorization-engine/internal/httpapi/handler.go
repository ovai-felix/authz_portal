package httpapi

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/idme/authorization-platform/services/authorization-engine/internal/emitter"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/evaluator"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/shadow"
)

// Handler implements HTTP endpoints for the authorization engine.
type Handler struct {
	hybrid    *evaluator.HybridEvaluator
	simulator *evaluator.Simulator
	emitter   *emitter.DecisionEmitter
	shadow    *shadow.ShadowEvaluator
}

// NewHandler creates an HTTP handler wired to the hybrid evaluator and simulator.
// The emitter and shadowEval may be nil if those features are disabled.
func NewHandler(hybrid *evaluator.HybridEvaluator, simulator *evaluator.Simulator, em *emitter.DecisionEmitter, shadowEval *shadow.ShadowEvaluator) *Handler {
	return &Handler{hybrid: hybrid, simulator: simulator, emitter: em, shadow: shadowEval}
}

// --- Request / Response types ------------------------------------------------

// CheckHTTPRequest is the JSON body for POST /v1/check.
type CheckHTTPRequest struct {
	TenantID   string            `json:"tenant_id"`
	SubjectID  string            `json:"subject_id"`
	Resource   string            `json:"resource"`
	Action     string            `json:"action"`
	Attributes map[string]string `json:"attributes,omitempty"`
}

// CheckHTTPResponse is the JSON response for POST /v1/check.
type CheckHTTPResponse struct {
	Allowed   bool                     `json:"allowed"`
	Reason    string                   `json:"reason"`
	Trace     []evaluator.TraceStep    `json:"trace"`
	DurationMs float64                 `json:"duration_ms"`
}

// BatchCheckHTTPRequest is the JSON body for POST /v1/batch-check.
type BatchCheckHTTPRequest struct {
	Checks []CheckHTTPRequest `json:"checks"`
}

// BatchCheckHTTPResponse is the JSON response for POST /v1/batch-check.
type BatchCheckHTTPResponse struct {
	Results []CheckHTTPResponse `json:"results"`
}

// SimulateHTTPRequest is the JSON body for POST /v1/simulate.
type SimulateHTTPRequest = evaluator.SimulationInput

// SimulateHTTPResponse is the JSON response for POST /v1/simulate.
type SimulateHTTPResponse struct {
	Results []evaluator.SimulationResult `json:"results"`
}

// --- Handlers ----------------------------------------------------------------

// Check handles POST /v1/check — single authorization evaluation.
func (h *Handler) Check(w http.ResponseWriter, r *http.Request) {
	var req CheckHTTPRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.TenantID == "" || req.SubjectID == "" || req.Resource == "" || req.Action == "" {
		writeError(w, http.StatusBadRequest, "tenant_id, subject_id, resource, and action are required")
		return
	}

	start := time.Now()
	decision, err := h.hybrid.Check(r.Context(), req.TenantID, req.SubjectID, req.Resource, req.Action, req.Attributes)
	duration := time.Since(start)

	durationMs := float64(duration.Microseconds()) / 1000.0

	if err != nil {
		h.emitHTTPDecision(req.TenantID, req.SubjectID, req.Resource, req.Action, "error", durationMs)
		writeError(w, http.StatusInternalServerError, "authorization check failed")
		return
	}

	decisionStr := "deny"
	if decision.Allowed {
		decisionStr = "allow"
	}
	h.emitHTTPDecision(req.TenantID, req.SubjectID, req.Resource, req.Action, decisionStr, durationMs)

	writeJSON(w, http.StatusOK, CheckHTTPResponse{
		Allowed:    decision.Allowed,
		Reason:     decision.Reason,
		Trace:      decision.Trace,
		DurationMs: durationMs,
	})
}

// BatchCheck handles POST /v1/batch-check — multiple authorization evaluations.
func (h *Handler) BatchCheck(w http.ResponseWriter, r *http.Request) {
	var req BatchCheckHTTPRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if len(req.Checks) == 0 {
		writeError(w, http.StatusBadRequest, "checks list must not be empty")
		return
	}
	if len(req.Checks) > 100 {
		writeError(w, http.StatusBadRequest, "max 100 checks per batch")
		return
	}

	results := make([]CheckHTTPResponse, 0, len(req.Checks))
	for _, c := range req.Checks {
		start := time.Now()
		decision, err := h.hybrid.Check(r.Context(), c.TenantID, c.SubjectID, c.Resource, c.Action, c.Attributes)
		duration := time.Since(start)

		if err != nil {
			results = append(results, CheckHTTPResponse{
				Allowed:    false,
				Reason:     "evaluation error",
				DurationMs: float64(duration.Microseconds()) / 1000.0,
			})
			continue
		}

		results = append(results, CheckHTTPResponse{
			Allowed:    decision.Allowed,
			Reason:     decision.Reason,
			Trace:      decision.Trace,
			DurationMs: float64(duration.Microseconds()) / 1000.0,
		})
	}

	writeJSON(w, http.StatusOK, BatchCheckHTTPResponse{Results: results})
}

// Simulate handles POST /v1/simulate — runs scenarios against in-memory policies.
func (h *Handler) Simulate(w http.ResponseWriter, r *http.Request) {
	var req SimulateHTTPRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if len(req.Scenarios) == 0 {
		writeError(w, http.StatusBadRequest, "scenarios list must not be empty")
		return
	}
	if len(req.Scenarios) > 100 {
		writeError(w, http.StatusBadRequest, "max 100 scenarios per simulation")
		return
	}

	results := h.simulator.Run(req)

	writeJSON(w, http.StatusOK, SimulateHTTPResponse{Results: results})
}

// Health handles GET /health.
func (h *Handler) Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

// CheckWithShadow handles POST /v1/check-with-shadow — evaluates against both
// active and shadow policies, returning comparison results.
func (h *Handler) CheckWithShadow(w http.ResponseWriter, r *http.Request) {
	if h.shadow == nil {
		writeError(w, http.StatusNotImplemented, "shadow evaluation not enabled")
		return
	}

	var req CheckHTTPRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.TenantID == "" || req.SubjectID == "" || req.Resource == "" || req.Action == "" {
		writeError(w, http.StatusBadRequest, "tenant_id, subject_id, resource, and action are required")
		return
	}

	result, err := h.shadow.CheckWithShadow(r.Context(), req.TenantID, req.SubjectID, req.Resource, req.Action, req.Attributes)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "shadow check failed")
		return
	}

	writeJSON(w, http.StatusOK, result)
}

// emitHTTPDecision sends a decision event through the async emitter.
func (h *Handler) emitHTTPDecision(tenantID, subjectID, resource, action, decision string, durationMs float64) {
	if h.emitter == nil {
		return
	}
	h.emitter.Emit(emitter.DecisionEvent{
		TenantID:          tenantID,
		DecisionID:        fmt.Sprintf("de_%s_%d", tenantID[:8], time.Now().UnixNano()),
		PrincipalHash:     emitter.HashPrincipal(subjectID),
		ResourceURN:       resource,
		Action:            action,
		Decision:          decision,
		EnforcementDomain: "internal",
		EnforcementPoint:  "http",
		EvaluationMs:      durationMs,
	})
}

// --- Helpers -----------------------------------------------------------------

func writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v) //nolint:errcheck
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}
