package handler

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	"github.com/idme/authorization-platform/services/authorization-engine/internal/emitter"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/evaluator"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/pb"
)

// ---------------------------------------------------------------------------
// AuthzHandler
// ---------------------------------------------------------------------------

// AuthzHandler implements pb.AuthorizationServiceServer by delegating policy
// evaluation to an Evaluator.
type AuthzHandler struct {
	pb.UnimplementedAuthorizationServiceServer
	eval     *evaluator.Evaluator
	logger   *slog.Logger
	emitter  *emitter.DecisionEmitter
}

// NewAuthzHandler creates a handler for the AuthorizationService gRPC
// endpoints. The emitter may be nil if decision event emission is disabled.
func NewAuthzHandler(eval *evaluator.Evaluator, logger *slog.Logger, em *emitter.DecisionEmitter) *AuthzHandler {
	return &AuthzHandler{eval: eval, logger: logger, emitter: em}
}

// Check handles a single authorization evaluation request.
func (h *AuthzHandler) Check(ctx context.Context, req *pb.CheckRequest) (*pb.CheckResponse, error) {
	if req.TenantID == "" || req.SubjectID == "" || req.Resource == "" || req.Action == "" {
		return nil, status.Error(codes.InvalidArgument, "tenant_id, subject_id, resource, and action are required")
	}

	start := time.Now()
	decision, err := h.eval.Check(ctx, req.TenantID, req.SubjectID, req.Resource, req.Action, req.Context)
	durationMs := float64(time.Since(start).Microseconds()) / 1000.0

	if err != nil {
		h.logger.Error("authorization check failed",
			slog.String("tenant_id", req.TenantID),
			slog.String("subject_id", req.SubjectID),
			slog.Any("error", err),
		)
		h.emitDecision(req.TenantID, req.SubjectID, req.Resource, req.Action, "error", durationMs)
		return nil, status.Errorf(codes.Internal, "authorization check failed: %v", err)
	}

	decisionStr := "deny"
	if decision.Allowed {
		decisionStr = "allow"
	}
	h.emitDecision(req.TenantID, req.SubjectID, req.Resource, req.Action, decisionStr, durationMs)

	return &pb.CheckResponse{
		Allowed:        decision.Allowed,
		DecisionReason: decision.Reason,
		EvaluatedAtMs:  decision.EvaluatedAtMs,
	}, nil
}

// BatchCheck handles multiple authorization checks in a single round-trip.
func (h *AuthzHandler) BatchCheck(ctx context.Context, req *pb.BatchCheckRequest) (*pb.BatchCheckResponse, error) {
	if len(req.Checks) == 0 {
		return nil, status.Error(codes.InvalidArgument, "checks list must not be empty")
	}

	results := make([]*pb.CheckResponse, 0, len(req.Checks))
	for _, c := range req.Checks {
		resp, err := h.Check(ctx, c)
		if err != nil {
			return nil, err
		}
		results = append(results, resp)
	}

	return &pb.BatchCheckResponse{Results: results}, nil
}

// emitDecision sends a decision event to the audit service via the async emitter.
func (h *AuthzHandler) emitDecision(tenantID, subjectID, resource, action, decision string, durationMs float64) {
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
		EnforcementPoint:  "grpc",
		EvaluationMs:      durationMs,
	})
}

// ---------------------------------------------------------------------------
// HealthHandler
// ---------------------------------------------------------------------------

// HealthHandler implements pb.HealthServiceServer and always reports the
// service as SERVING.
type HealthHandler struct {
	pb.UnimplementedHealthServiceServer
}

// NewHealthHandler creates a handler for the HealthService gRPC endpoint.
func NewHealthHandler() *HealthHandler {
	return &HealthHandler{}
}

// Check returns the current serving status. This implementation always
// reports SERVING; a future enhancement may probe backing stores.
func (h *HealthHandler) Check(_ context.Context, _ *pb.HealthCheckRequest) (*pb.HealthCheckResponse, error) {
	return &pb.HealthCheckResponse{Status: pb.ServingStatusServing}, nil
}
