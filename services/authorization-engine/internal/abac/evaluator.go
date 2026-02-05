package abac

import (
	"context"
	"fmt"
	"sort"
)

// ABACDecision carries the result of an ABAC evaluation.
type ABACDecision struct {
	Allowed        bool
	Effect         string // "allow", "deny", or "" if no policy matched
	Reason         string
	MatchedPolicy  string // name of the matched policy, if any
	PoliciesChecked int
}

// ABACEvaluator evaluates ABAC policies for a given request.
type ABACEvaluator struct {
	store ABACStore
}

// NewABACEvaluator creates an evaluator backed by the given store.
func NewABACEvaluator(store ABACStore) *ABACEvaluator {
	return &ABACEvaluator{store: store}
}

// Evaluate loads ABAC policies for the tenant and evaluates them against the
// request. Policies are evaluated in priority order (highest first). At the
// same priority level, deny-overrides: if any deny policy matches, the result
// is deny regardless of allow policies at that priority.
func (e *ABACEvaluator) Evaluate(ctx context.Context, tenantID, resource, action string, attributes map[string]string) (ABACDecision, error) {
	policies, err := e.store.GetPolicies(ctx, tenantID, resource)
	if err != nil {
		return ABACDecision{
			Allowed: false,
			Reason:  "error loading ABAC policies",
		}, fmt.Errorf("abac evaluate: %w", err)
	}

	if len(policies) == 0 {
		return ABACDecision{
			Allowed: true,
			Reason:  "no ABAC policies defined",
		}, nil
	}

	// Sort by priority descending (highest priority first)
	sort.Slice(policies, func(i, j int) bool {
		return policies[i].Priority > policies[j].Priority
	})

	return e.evaluatePolicies(policies, resource, action, attributes), nil
}

// EvaluateWithPolicies evaluates the given policies directly (for simulation).
func (e *ABACEvaluator) EvaluateWithPolicies(policies []ABACPolicy, resource, action string, attributes map[string]string) ABACDecision {
	if len(policies) == 0 {
		return ABACDecision{
			Allowed: true,
			Reason:  "no ABAC policies defined",
		}
	}

	sorted := make([]ABACPolicy, len(policies))
	copy(sorted, policies)
	sort.Slice(sorted, func(i, j int) bool {
		return sorted[i].Priority > sorted[j].Priority
	})

	return e.evaluatePolicies(sorted, resource, action, attributes)
}

func (e *ABACEvaluator) evaluatePolicies(policies []ABACPolicy, resource, action string, attributes map[string]string) ABACDecision {
	checked := 0

	// Group by priority and apply deny-overrides within same priority
	type priorityGroup struct {
		priority int
		policies []ABACPolicy
	}

	groups := []priorityGroup{}
	var currentGroup *priorityGroup
	for _, p := range policies {
		if currentGroup == nil || currentGroup.priority != p.Priority {
			groups = append(groups, priorityGroup{priority: p.Priority})
			currentGroup = &groups[len(groups)-1]
		}
		currentGroup.policies = append(currentGroup.policies, p)
	}

	for _, group := range groups {
		var matchedAllow *ABACPolicy
		for i := range group.policies {
			p := &group.policies[i]
			checked++
			if !p.Match(resource, action, attributes) {
				continue
			}

			// Deny-overrides at same priority
			if p.Effect == "deny" {
				return ABACDecision{
					Allowed:         false,
					Effect:          "deny",
					Reason:          fmt.Sprintf("denied by ABAC policy '%s' (priority %d)", p.Name, p.Priority),
					MatchedPolicy:   p.Name,
					PoliciesChecked: checked,
				}
			}
			if matchedAllow == nil {
				matchedAllow = p
			}
		}

		if matchedAllow != nil {
			return ABACDecision{
				Allowed:         true,
				Effect:          "allow",
				Reason:          fmt.Sprintf("allowed by ABAC policy '%s' (priority %d)", matchedAllow.Name, matchedAllow.Priority),
				MatchedPolicy:   matchedAllow.Name,
				PoliciesChecked: checked,
			}
		}
	}

	return ABACDecision{
		Allowed:         true,
		Reason:          "no matching ABAC policies, defaulting to allow",
		PoliciesChecked: checked,
	}
}
