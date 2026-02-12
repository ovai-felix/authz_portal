import type { DecisionEvent } from "@/types/decisions";
import type { PaginatedResponse } from "@/types/pagination";

export interface DecisionFilters {
  resource_urn?: string;
  policy_urn?: string;
  decision?: string;
  action?: string;
  enforcement_domain?: string;
  from?: string;
  to?: string;
}

export async function fetchDecisionEvents(
  filters: DecisionFilters,
  cursor?: string
): Promise<PaginatedResponse<DecisionEvent>> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  if (filters.resource_urn) params.set("resource_urn", filters.resource_urn);
  if (filters.policy_urn) params.set("policy_urn", filters.policy_urn);
  if (filters.decision) params.set("decision", filters.decision);
  if (filters.action) params.set("action", filters.action);
  if (filters.enforcement_domain) params.set("enforcement_domain", filters.enforcement_domain);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  params.set("size", "25");

  const res = await fetch(`/api/authz/v2/audit/decisions?${params}`);
  if (!res.ok) throw new Error("Failed to fetch decision events");
  return res.json();
}
