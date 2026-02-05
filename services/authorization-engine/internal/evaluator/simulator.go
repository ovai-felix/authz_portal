package evaluator

import (
	"time"

	"github.com/idme/authorization-platform/services/authorization-engine/internal/abac"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/store"
)

// SimulationInput contains in-memory permissions, ABAC policies, and test
// scenarios. No database lookups are performed during simulation.
type SimulationInput struct {
	Permissions  []store.Permission   `json:"permissions"`
	ABACPolicies []abac.ABACPolicy    `json:"abac_policies"`
	Scenarios    []SimulationScenario `json:"scenarios"`
}

// SimulationScenario describes a single test case for the simulator.
type SimulationScenario struct {
	Name            string            `json:"name"`
	Resource        string            `json:"resource"`
	Action          string            `json:"action"`
	Attributes      map[string]string `json:"attributes,omitempty"`
	ExpectedAllowed *bool             `json:"expected_allowed,omitempty"`
}

// SimulationResult carries the outcome of one simulated scenario.
type SimulationResult struct {
	Name            string      `json:"name"`
	Allowed         bool        `json:"allowed"`
	Reason          string      `json:"reason"`
	Trace           []TraceStep `json:"trace"`
	MatchesExpected *bool       `json:"matches_expected,omitempty"`
	DurationMs      float64     `json:"duration_ms"`
}

// Simulator runs hybrid evaluations against in-memory data.
type Simulator struct {
	hybrid *HybridEvaluator
}

// NewSimulator creates a simulator that delegates to a HybridEvaluator.
func NewSimulator(hybrid *HybridEvaluator) *Simulator {
	return &Simulator{hybrid: hybrid}
}

// Run executes all scenarios in the input and returns results.
func (s *Simulator) Run(input SimulationInput) []SimulationResult {
	results := make([]SimulationResult, 0, len(input.Scenarios))

	for _, scenario := range input.Scenarios {
		start := time.Now()
		decision := s.hybrid.CheckWithPermissionsAndPolicies(
			input.Permissions,
			input.ABACPolicies,
			scenario.Resource,
			scenario.Action,
			scenario.Attributes,
		)
		duration := time.Since(start)

		result := SimulationResult{
			Name:       scenario.Name,
			Allowed:    decision.Allowed,
			Reason:     decision.Reason,
			Trace:      decision.Trace,
			DurationMs: float64(duration.Microseconds()) / 1000.0,
		}

		if scenario.ExpectedAllowed != nil {
			matches := decision.Allowed == *scenario.ExpectedAllowed
			result.MatchesExpected = &matches
		}

		results = append(results, result)
	}

	return results
}
