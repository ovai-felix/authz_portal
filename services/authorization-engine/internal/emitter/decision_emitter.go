package emitter

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"sync"
	"time"
)

// DecisionEvent represents an authorization decision to be sent to the audit service.
type DecisionEvent struct {
	TenantID             string                   `json:"tenant_id"`
	DecisionID           string                   `json:"decision_id"`
	PrincipalHash        string                   `json:"principal_hash"`
	ResourceURN          string                   `json:"resource_urn"`
	Action               string                   `json:"action"`
	Decision             string                   `json:"decision"`
	PolicyURN            string                   `json:"policy_urn,omitempty"`
	EnforcementDomain    string                   `json:"enforcement_domain"`
	EnforcementPoint     string                   `json:"enforcement_point,omitempty"`
	EvaluationMs         float64                  `json:"evaluation_ms"`
	ContextAttributesHash string                  `json:"context_attributes_hash,omitempty"`
	Trace                []map[string]interface{} `json:"trace,omitempty"`
	CallerType           string                   `json:"caller_type,omitempty"`
	SDKVersion           string                   `json:"sdk_version,omitempty"`
}

// DecisionEmitter sends decision events asynchronously to the audit service.
type DecisionEmitter struct {
	auditURL string
	client   *http.Client
	logger   *slog.Logger
	ch       chan DecisionEvent
	wg       sync.WaitGroup
}

// NewDecisionEmitter creates a new emitter. bufSize controls the async channel capacity.
func NewDecisionEmitter(auditURL string, logger *slog.Logger, bufSize int) *DecisionEmitter {
	if bufSize <= 0 {
		bufSize = 1024
	}
	e := &DecisionEmitter{
		auditURL: auditURL,
		client: &http.Client{
			Timeout: 5 * time.Second,
		},
		logger: logger,
		ch:     make(chan DecisionEvent, bufSize),
	}
	e.wg.Add(1)
	go e.processLoop()
	return e
}

// Emit enqueues a decision event for async delivery.
func (e *DecisionEmitter) Emit(event DecisionEvent) {
	select {
	case e.ch <- event:
	default:
		e.logger.Warn("decision emitter channel full, dropping event",
			slog.String("decision_id", event.DecisionID))
	}
}

// Close drains the channel and waits for pending sends.
func (e *DecisionEmitter) Close() {
	close(e.ch)
	e.wg.Wait()
}

func (e *DecisionEmitter) processLoop() {
	defer e.wg.Done()
	for event := range e.ch {
		if err := e.send(event); err != nil {
			e.logger.Error("failed to emit decision event",
				slog.String("decision_id", event.DecisionID),
				slog.Any("error", err))
		}
	}
}

func (e *DecisionEmitter) send(event DecisionEvent) error {
	body, err := json.Marshal(event)
	if err != nil {
		return fmt.Errorf("marshal decision event: %w", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, http.MethodPost,
		e.auditURL+"/internal/audit/decisions", bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("create request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := e.client.Do(req)
	if err != nil {
		return fmt.Errorf("send request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 300 {
		return fmt.Errorf("audit service returned status %d", resp.StatusCode)
	}
	return nil
}

// HashPrincipal produces a stable SHA-256 hash of a subject identifier.
func HashPrincipal(subjectID string) string {
	h := sha256.Sum256([]byte(subjectID))
	return fmt.Sprintf("%x", h[:])
}
