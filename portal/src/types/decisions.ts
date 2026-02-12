export interface DecisionEvent {
  id: string;
  decision_id: string;
  principal_hash: string;
  resource_urn: string;
  action: string;
  decision: "allow" | "deny" | "abstain" | "error";
  policy_urn: string | null;
  enforcement_domain: "internal" | "external" | "cross";
  enforcement_point: string | null;
  evaluation_ms: number;
  context_attributes_hash: string | null;
  trace: Record<string, unknown>[];
  caller_type: string | null;
  sdk_version: string | null;
  created_at: string;
}
