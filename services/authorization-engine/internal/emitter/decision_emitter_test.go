package emitter

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestDecisionEmitter_Emit(t *testing.T) {
	received := make(chan DecisionEvent, 1)

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		var event DecisionEvent
		if err := json.Unmarshal(body, &event); err != nil {
			t.Errorf("unmarshal event: %v", err)
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		received <- event
		w.WriteHeader(http.StatusCreated)
	}))
	defer server.Close()

	logger := slog.Default()
	em := NewDecisionEmitter(server.URL, logger, 10)
	defer em.Close()

	event := DecisionEvent{
		TenantID:          "00000000-0000-0000-0000-000000000001",
		DecisionID:        "test-dec-001",
		PrincipalHash:     HashPrincipal("user-1"),
		ResourceURN:       "urn:authz:tenant1:internal:document:doc-123",
		Action:            "read",
		Decision:          "allow",
		EnforcementDomain: "internal",
		EvaluationMs:      1.5,
	}

	em.Emit(event)

	select {
	case got := <-received:
		if got.DecisionID != event.DecisionID {
			t.Errorf("expected decision_id %s, got %s", event.DecisionID, got.DecisionID)
		}
		if got.Decision != "allow" {
			t.Errorf("expected decision 'allow', got %s", got.Decision)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("timed out waiting for emitted event")
	}
}

func TestHashPrincipal(t *testing.T) {
	h1 := HashPrincipal("user-1")
	h2 := HashPrincipal("user-1")
	h3 := HashPrincipal("user-2")

	if h1 != h2 {
		t.Error("same input should produce same hash")
	}
	if h1 == h3 {
		t.Error("different input should produce different hash")
	}
	if len(h1) != 64 {
		t.Errorf("expected 64-char hex hash, got length %d", len(h1))
	}
}
