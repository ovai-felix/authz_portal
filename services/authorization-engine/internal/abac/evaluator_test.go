package abac

import (
	"context"
	"encoding/json"
	"testing"
)

func jsonRaw(v interface{}) json.RawMessage {
	b, _ := json.Marshal(v)
	return b
}

// ---------------------------------------------------------------------------
// Condition operator tests
// ---------------------------------------------------------------------------

func TestCondition_Eq(t *testing.T) {
	c := Condition{AttributeSource: "subject", AttributeKey: "role", Operator: "eq", Value: jsonRaw("admin")}
	if !c.Evaluate(map[string]string{"subject.role": "admin"}) {
		t.Error("expected eq match")
	}
	if c.Evaluate(map[string]string{"subject.role": "user"}) {
		t.Error("expected eq no match")
	}
}

func TestCondition_Neq(t *testing.T) {
	c := Condition{AttributeSource: "subject", AttributeKey: "role", Operator: "neq", Value: jsonRaw("guest")}
	if !c.Evaluate(map[string]string{"subject.role": "admin"}) {
		t.Error("expected neq match")
	}
	if c.Evaluate(map[string]string{"subject.role": "guest"}) {
		t.Error("expected neq no match")
	}
}

func TestCondition_In(t *testing.T) {
	c := Condition{AttributeSource: "subject", AttributeKey: "dept", Operator: "in", Value: jsonRaw([]string{"engineering", "security"})}
	if !c.Evaluate(map[string]string{"subject.dept": "engineering"}) {
		t.Error("expected in match")
	}
	if c.Evaluate(map[string]string{"subject.dept": "marketing"}) {
		t.Error("expected in no match")
	}
}

func TestCondition_NotIn(t *testing.T) {
	c := Condition{AttributeSource: "subject", AttributeKey: "dept", Operator: "not_in", Value: jsonRaw([]string{"hr", "legal"})}
	if !c.Evaluate(map[string]string{"subject.dept": "engineering"}) {
		t.Error("expected not_in match")
	}
	if c.Evaluate(map[string]string{"subject.dept": "hr"}) {
		t.Error("expected not_in no match")
	}
}

func TestCondition_Gt(t *testing.T) {
	c := Condition{AttributeSource: "subject", AttributeKey: "clearance", Operator: "gt", Value: jsonRaw(3.0)}
	if !c.Evaluate(map[string]string{"subject.clearance": "5"}) {
		t.Error("expected gt match")
	}
	if c.Evaluate(map[string]string{"subject.clearance": "3"}) {
		t.Error("expected gt no match for equal")
	}
	if c.Evaluate(map[string]string{"subject.clearance": "1"}) {
		t.Error("expected gt no match for less")
	}
}

func TestCondition_Gte(t *testing.T) {
	c := Condition{AttributeSource: "subject", AttributeKey: "level", Operator: "gte", Value: jsonRaw(3.0)}
	if !c.Evaluate(map[string]string{"subject.level": "3"}) {
		t.Error("expected gte match for equal")
	}
	if !c.Evaluate(map[string]string{"subject.level": "5"}) {
		t.Error("expected gte match for greater")
	}
}

func TestCondition_Lt(t *testing.T) {
	c := Condition{AttributeSource: "environment", AttributeKey: "risk_score", Operator: "lt", Value: jsonRaw(50.0)}
	if !c.Evaluate(map[string]string{"environment.risk_score": "30"}) {
		t.Error("expected lt match")
	}
	if c.Evaluate(map[string]string{"environment.risk_score": "50"}) {
		t.Error("expected lt no match for equal")
	}
}

func TestCondition_Lte(t *testing.T) {
	c := Condition{AttributeSource: "environment", AttributeKey: "risk_score", Operator: "lte", Value: jsonRaw(50.0)}
	if !c.Evaluate(map[string]string{"environment.risk_score": "50"}) {
		t.Error("expected lte match for equal")
	}
}

func TestCondition_Contains(t *testing.T) {
	c := Condition{AttributeSource: "resource", AttributeKey: "path", Operator: "contains", Value: jsonRaw("/admin/")}
	if !c.Evaluate(map[string]string{"resource.path": "/api/admin/users"}) {
		t.Error("expected contains match")
	}
	if c.Evaluate(map[string]string{"resource.path": "/api/public/users"}) {
		t.Error("expected contains no match")
	}
}

func TestCondition_StartsWith(t *testing.T) {
	c := Condition{AttributeSource: "resource", AttributeKey: "path", Operator: "starts_with", Value: jsonRaw("/api/")}
	if !c.Evaluate(map[string]string{"resource.path": "/api/users"}) {
		t.Error("expected starts_with match")
	}
	if c.Evaluate(map[string]string{"resource.path": "/web/users"}) {
		t.Error("expected starts_with no match")
	}
}

func TestCondition_Regex(t *testing.T) {
	c := Condition{AttributeSource: "subject", AttributeKey: "email", Operator: "regex", Value: jsonRaw(`^.*@idme\.com$`)}
	if !c.Evaluate(map[string]string{"subject.email": "user@idme.com"}) {
		t.Error("expected regex match")
	}
	if c.Evaluate(map[string]string{"subject.email": "user@gmail.com"}) {
		t.Error("expected regex no match")
	}
}

func TestCondition_Exists(t *testing.T) {
	c := Condition{AttributeSource: "context", AttributeKey: "mfa_verified", Operator: "exists", Value: jsonRaw("")}
	if !c.Evaluate(map[string]string{"context.mfa_verified": "true"}) {
		t.Error("expected exists match")
	}
	if c.Evaluate(map[string]string{}) {
		t.Error("expected exists no match")
	}
}

// ---------------------------------------------------------------------------
// ABACPolicy match tests
// ---------------------------------------------------------------------------

func TestABACPolicy_Match(t *testing.T) {
	p := ABACPolicy{
		ResourcePattern: "documents",
		ActionPattern:   "read",
		Conditions: []Condition{
			{AttributeSource: "subject", AttributeKey: "dept", Operator: "eq", Value: jsonRaw("engineering")},
		},
	}

	if !p.Match("documents", "read", map[string]string{"subject.dept": "engineering"}) {
		t.Error("expected policy match")
	}
	if p.Match("documents", "write", map[string]string{"subject.dept": "engineering"}) {
		t.Error("expected no match on wrong action")
	}
	if p.Match("documents", "read", map[string]string{"subject.dept": "marketing"}) {
		t.Error("expected no match on wrong attribute")
	}
}

func TestABACPolicy_WildcardMatch(t *testing.T) {
	p := ABACPolicy{
		ResourcePattern: "*",
		ActionPattern:   "*",
		Conditions:      []Condition{},
	}
	if !p.Match("anything", "any_action", map[string]string{}) {
		t.Error("expected wildcard match")
	}
}

func TestABACPolicy_GlobMatch(t *testing.T) {
	p := ABACPolicy{
		ResourcePattern: "doc*",
		ActionPattern:   "*",
		Conditions:      []Condition{},
	}
	if !p.Match("documents", "read", map[string]string{}) {
		t.Error("expected glob match")
	}
	if p.Match("users", "read", map[string]string{}) {
		t.Error("expected no glob match")
	}
}

// ---------------------------------------------------------------------------
// Evaluator tests
// ---------------------------------------------------------------------------

func TestEvaluator_PriorityOrdering(t *testing.T) {
	eval := NewABACEvaluator(nil)

	policies := []ABACPolicy{
		{Name: "low-allow", Priority: 1, Effect: "allow", ResourcePattern: "*", ActionPattern: "*"},
		{Name: "high-deny", Priority: 10, Effect: "deny", ResourcePattern: "*", ActionPattern: "*"},
	}

	decision := eval.EvaluateWithPolicies(policies, "docs", "read", map[string]string{})
	if decision.Allowed {
		t.Error("expected deny from higher priority policy")
	}
	if decision.MatchedPolicy != "high-deny" {
		t.Errorf("expected matched policy 'high-deny', got '%s'", decision.MatchedPolicy)
	}
}

func TestEvaluator_DenyOverridesAtSamePriority(t *testing.T) {
	eval := NewABACEvaluator(nil)

	policies := []ABACPolicy{
		{Name: "allow-all", Priority: 5, Effect: "allow", ResourcePattern: "*", ActionPattern: "*"},
		{Name: "deny-write", Priority: 5, Effect: "deny", ResourcePattern: "*", ActionPattern: "write"},
	}

	decision := eval.EvaluateWithPolicies(policies, "docs", "write", map[string]string{})
	if decision.Allowed {
		t.Error("expected deny to override allow at same priority")
	}

	// read should still be allowed
	decision = eval.EvaluateWithPolicies(policies, "docs", "read", map[string]string{})
	if !decision.Allowed {
		t.Error("expected read to be allowed")
	}
}

func TestEvaluator_NoPolicies(t *testing.T) {
	eval := NewABACEvaluator(nil)
	decision := eval.EvaluateWithPolicies(nil, "docs", "read", map[string]string{})
	if !decision.Allowed {
		t.Error("expected allow when no policies defined")
	}
}

func TestEvaluator_NoMatchingPolicies(t *testing.T) {
	eval := NewABACEvaluator(nil)
	policies := []ABACPolicy{
		{
			Name: "specific", Priority: 5, Effect: "deny",
			ResourcePattern: "secret", ActionPattern: "read",
			Conditions: []Condition{
				{AttributeSource: "subject", AttributeKey: "role", Operator: "eq", Value: jsonRaw("guest")},
			},
		},
	}

	decision := eval.EvaluateWithPolicies(policies, "public", "read", map[string]string{"subject.role": "user"})
	if !decision.Allowed {
		t.Error("expected allow when no policies match")
	}
}

func TestEvaluator_ConditionANDSemantics(t *testing.T) {
	eval := NewABACEvaluator(nil)
	policies := []ABACPolicy{
		{
			Name: "strict", Priority: 5, Effect: "allow",
			ResourcePattern: "*", ActionPattern: "*",
			Conditions: []Condition{
				{AttributeSource: "subject", AttributeKey: "role", Operator: "eq", Value: jsonRaw("admin")},
				{AttributeSource: "context", AttributeKey: "mfa", Operator: "eq", Value: jsonRaw("true")},
			},
		},
	}

	// Both conditions met
	decision := eval.EvaluateWithPolicies(policies, "docs", "read", map[string]string{
		"subject.role": "admin",
		"context.mfa":  "true",
	})
	if !decision.Allowed || decision.MatchedPolicy != "strict" {
		t.Error("expected allow when both conditions met")
	}

	// Only one condition met — should not match, default allow
	decision = eval.EvaluateWithPolicies(policies, "docs", "read", map[string]string{
		"subject.role": "admin",
		"context.mfa":  "false",
	})
	if decision.MatchedPolicy == "strict" {
		t.Error("expected no match when only one condition met")
	}
}

// Verify interface compliance at compile time.
var _ ABACStore = (*PostgresABACStore)(nil)
var _ ABACStore = (*CachedABACStore)(nil)

// Stub store for testing Evaluate with context.
type stubABACStore struct {
	policies []ABACPolicy
}

func (s *stubABACStore) GetPolicies(_ context.Context, _, _ string) ([]ABACPolicy, error) {
	return s.policies, nil
}

func TestEvaluator_WithStore(t *testing.T) {
	store := &stubABACStore{
		policies: []ABACPolicy{
			{Name: "deny-guests", Priority: 10, Effect: "deny", ResourcePattern: "*", ActionPattern: "*",
				Conditions: []Condition{
					{AttributeSource: "subject", AttributeKey: "role", Operator: "eq", Value: jsonRaw("guest")},
				}},
			{Name: "allow-all", Priority: 1, Effect: "allow", ResourcePattern: "*", ActionPattern: "*"},
		},
	}

	eval := NewABACEvaluator(store)

	decision, err := eval.Evaluate(context.Background(), "tenant1", "docs", "read", map[string]string{"subject.role": "guest"})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if decision.Allowed {
		t.Error("expected deny for guest")
	}

	decision, err = eval.Evaluate(context.Background(), "tenant1", "docs", "read", map[string]string{"subject.role": "admin"})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !decision.Allowed {
		t.Error("expected allow for admin")
	}
}
