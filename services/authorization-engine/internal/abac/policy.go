package abac

import (
	"path"
	"strings"
)

// ABACPolicy represents an attribute-based access control policy with its
// associated conditions.
type ABACPolicy struct {
	ID              string      `json:"id"`
	TenantID        string      `json:"tenant_id"`
	Name            string      `json:"name"`
	Description     string      `json:"description"`
	Priority        int         `json:"priority"`
	Effect          string      `json:"effect"` // "allow" or "deny"
	ResourcePattern string      `json:"resource_pattern"`
	ActionPattern   string      `json:"action_pattern"`
	Enabled         bool        `json:"enabled"`
	Conditions      []Condition `json:"conditions"`
}

// Match checks whether this policy applies to the given resource, action, and
// attributes. A policy matches when:
//  1. The resource matches the resource_pattern (supports glob via path.Match)
//  2. The action matches the action_pattern (supports glob via path.Match)
//  3. ALL conditions evaluate to true (AND semantics)
func (p *ABACPolicy) Match(resource, action string, attributes map[string]string) bool {
	if !matchPattern(p.ResourcePattern, resource) {
		return false
	}
	if !matchPattern(p.ActionPattern, action) {
		return false
	}

	// AND semantics: all conditions must pass
	for i := range p.Conditions {
		if !p.Conditions[i].Evaluate(attributes) {
			return false
		}
	}
	return true
}

// matchPattern checks if the value matches the pattern. A wildcard "*" matches
// everything. Otherwise path.Match is used for glob matching.
func matchPattern(pattern, value string) bool {
	if pattern == "*" {
		return true
	}
	// Try exact match first
	if pattern == value {
		return true
	}
	// Try glob match
	if strings.ContainsAny(pattern, "*?[") {
		matched, err := path.Match(pattern, value)
		if err != nil {
			return false
		}
		return matched
	}
	return false
}
