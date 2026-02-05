// Package pb provides hand-coded protobuf-compatible message types for the
// authorization engine gRPC services. These types mirror the definitions in
// proto/authz/v1/authz.proto but are implemented as plain Go structs with
// a JSON codec so the service compiles and runs without protoc-generated code.
//
// When proto code generation is set up (see Makefile), replace this package
// with the generated output.
package pb

import (
	"encoding/json"
	"fmt"
)

// CheckRequest represents an authorization check for a single subject action.
type CheckRequest struct {
	TenantID  string            `json:"tenant_id,omitempty"`
	SubjectID string            `json:"subject_id,omitempty"`
	Resource  string            `json:"resource,omitempty"`
	Action    string            `json:"action,omitempty"`
	Context   map[string]string `json:"context,omitempty"`
}

func (x *CheckRequest) Reset()         { *x = CheckRequest{} }
func (x *CheckRequest) String() string { return fmt.Sprintf("%+v", *x) }
func (x *CheckRequest) ProtoMessage()  {}

// CheckResponse carries the result of a single authorization evaluation.
type CheckResponse struct {
	Allowed        bool   `json:"allowed,omitempty"`
	DecisionReason string `json:"decision_reason,omitempty"`
	EvaluatedAtMs  int64  `json:"evaluated_at_ms,omitempty"`
}

func (x *CheckResponse) Reset()         { *x = CheckResponse{} }
func (x *CheckResponse) String() string { return fmt.Sprintf("%+v", *x) }
func (x *CheckResponse) ProtoMessage()  {}

// BatchCheckRequest holds multiple authorization checks to evaluate in a
// single round-trip.
type BatchCheckRequest struct {
	Checks []*CheckRequest `json:"checks,omitempty"`
}

func (x *BatchCheckRequest) Reset()         { *x = BatchCheckRequest{} }
func (x *BatchCheckRequest) String() string { return fmt.Sprintf("%+v", *x) }
func (x *BatchCheckRequest) ProtoMessage()  {}

// BatchCheckResponse carries results for every check in the corresponding
// BatchCheckRequest, maintaining positional alignment.
type BatchCheckResponse struct {
	Results []*CheckResponse `json:"results,omitempty"`
}

func (x *BatchCheckResponse) Reset()         { *x = BatchCheckResponse{} }
func (x *BatchCheckResponse) String() string { return fmt.Sprintf("%+v", *x) }
func (x *BatchCheckResponse) ProtoMessage()  {}

// HealthCheckRequest is an empty request used by the health checking service.
type HealthCheckRequest struct{}

func (x *HealthCheckRequest) Reset()         { *x = HealthCheckRequest{} }
func (x *HealthCheckRequest) String() string { return "HealthCheckRequest{}" }
func (x *HealthCheckRequest) ProtoMessage()  {}

// ServingStatus mirrors the HealthCheckResponse.ServingStatus enum from the
// proto definition.
type ServingStatus int32

const (
	ServingStatusUnknown    ServingStatus = 0
	ServingStatusServing    ServingStatus = 1
	ServingStatusNotServing ServingStatus = 2
)

// HealthCheckResponse carries the serving status of the service.
type HealthCheckResponse struct {
	Status ServingStatus `json:"status,omitempty"`
}

func (x *HealthCheckResponse) Reset()         { *x = HealthCheckResponse{} }
func (x *HealthCheckResponse) String() string { return fmt.Sprintf("%+v", *x) }
func (x *HealthCheckResponse) ProtoMessage()  {}

// ---------------------------------------------------------------------------
// Trace / ABAC / Simulation types (used by the HTTP API layer)
// ---------------------------------------------------------------------------

// TraceStep records one step in a hybrid evaluation.
type TraceStep struct {
	Phase      string `json:"phase"`
	Allowed    bool   `json:"allowed"`
	Reason     string `json:"reason"`
	DurationUs int64  `json:"duration_us,omitempty"`
}

// ABACDetails carries details about ABAC conditions matched.
type ABACDetails struct {
	PolicyName      string `json:"policy_name"`
	Effect          string `json:"effect"`
	PoliciesChecked int    `json:"policies_checked"`
}

// SimulateRequest is the HTTP request body for POST /v1/simulate.
type SimulateRequest struct {
	Permissions  []PermissionInput `json:"permissions"`
	ABACPolicies []ABACPolicyInput `json:"abac_policies"`
	Scenarios    []ScenarioInput   `json:"scenarios"`
}

// PermissionInput is a serialisable permission for simulation.
type PermissionInput struct {
	Resource string `json:"resource"`
	Action   string `json:"action"`
}

// ABACPolicyInput is a serialisable ABAC policy for simulation.
type ABACPolicyInput struct {
	Name            string           `json:"name"`
	Priority        int              `json:"priority"`
	Effect          string           `json:"effect"`
	ResourcePattern string           `json:"resource_pattern"`
	ActionPattern   string           `json:"action_pattern"`
	Conditions      []ConditionInput `json:"conditions"`
}

// ConditionInput is a serialisable ABAC condition for simulation.
type ConditionInput struct {
	AttributeSource string          `json:"attribute_source"`
	AttributeKey    string          `json:"attribute_key"`
	Operator        string          `json:"operator"`
	Value           json.RawMessage `json:"value"`
}

// ScenarioInput describes a single simulation test case.
type ScenarioInput struct {
	Name            string            `json:"name"`
	Resource        string            `json:"resource"`
	Action          string            `json:"action"`
	Attributes      map[string]string `json:"attributes,omitempty"`
	ExpectedAllowed *bool             `json:"expected_allowed,omitempty"`
}

// SimulateResponse is the HTTP response for POST /v1/simulate.
type SimulateResponse struct {
	Results []ScenarioResult `json:"results"`
}

// ScenarioResult is the outcome of one simulated scenario.
type ScenarioResult struct {
	Name            string      `json:"name"`
	Allowed         bool        `json:"allowed"`
	Reason          string      `json:"reason"`
	Trace           []TraceStep `json:"trace"`
	MatchesExpected *bool       `json:"matches_expected,omitempty"`
	DurationMs      float64     `json:"duration_ms"`
}
