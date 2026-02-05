package evaluator

import (
	"context"
	"errors"
	"log/slog"
	"os"
	"testing"

	"github.com/idme/authorization-platform/services/authorization-engine/internal/store"
)

// ---------------------------------------------------------------------------
// Mock store
// ---------------------------------------------------------------------------

type mockStore struct {
	perms []store.Permission
	err   error
}

func (m *mockStore) GetPermissions(_ context.Context, _, _ string) ([]store.Permission, error) {
	return m.perms, m.err
}

func newTestEvaluator(perms []store.Permission, storeErr error) *Evaluator {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	return New(&mockStore{perms: perms, err: storeErr}, logger)
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

func TestCheck_Allowed(t *testing.T) {
	eval := newTestEvaluator([]store.Permission{
		{Resource: "documents", Action: "read"},
		{Resource: "documents", Action: "write"},
	}, nil)

	d, err := eval.Check(context.Background(), "t1", "u1", "documents", "read", nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !d.Allowed {
		t.Fatal("expected allowed=true")
	}
	if d.EvaluatedAtMs == 0 {
		t.Fatal("expected evaluated_at_ms to be set")
	}
}

func TestCheck_Denied(t *testing.T) {
	eval := newTestEvaluator([]store.Permission{
		{Resource: "documents", Action: "read"},
	}, nil)

	d, err := eval.Check(context.Background(), "t1", "u1", "documents", "delete", nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if d.Allowed {
		t.Fatal("expected allowed=false")
	}
}

func TestCheck_NoPermissions(t *testing.T) {
	eval := newTestEvaluator(nil, nil)

	d, err := eval.Check(context.Background(), "t1", "u1", "documents", "read", nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if d.Allowed {
		t.Fatal("expected allowed=false for empty permissions")
	}
	if d.Reason != "no permissions assigned" {
		t.Fatalf("unexpected reason: %s", d.Reason)
	}
}

func TestCheck_WildcardResource(t *testing.T) {
	eval := newTestEvaluator([]store.Permission{
		{Resource: "*", Action: "read"},
	}, nil)

	d, err := eval.Check(context.Background(), "t1", "u1", "anything", "read", nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !d.Allowed {
		t.Fatal("expected allowed=true for wildcard resource")
	}
}

func TestCheck_WildcardAction(t *testing.T) {
	eval := newTestEvaluator([]store.Permission{
		{Resource: "documents", Action: "*"},
	}, nil)

	d, err := eval.Check(context.Background(), "t1", "u1", "documents", "delete", nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !d.Allowed {
		t.Fatal("expected allowed=true for wildcard action")
	}
}

func TestCheck_WildcardBoth(t *testing.T) {
	eval := newTestEvaluator([]store.Permission{
		{Resource: "*", Action: "*"},
	}, nil)

	d, err := eval.Check(context.Background(), "t1", "u1", "anything", "anything", nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !d.Allowed {
		t.Fatal("expected allowed=true for full wildcard")
	}
}

func TestCheck_StoreError(t *testing.T) {
	eval := newTestEvaluator(nil, errors.New("db connection failed"))

	d, err := eval.Check(context.Background(), "t1", "u1", "documents", "read", nil)
	if err == nil {
		t.Fatal("expected an error when store fails")
	}
	if d.Allowed {
		t.Fatal("expected allowed=false on store error")
	}
}
