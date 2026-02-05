import { apiGet, apiPost, apiPut } from "./client";
import type { Policy, PolicyVersion, CreatePolicyInput, UpdatePolicyDraftInput, PublishPolicyInput } from "@/types/api";
import type { PaginatedResponse, PaginationParams } from "@/types/pagination";

export async function listPolicies(params?: PaginationParams): Promise<PaginatedResponse<Policy>> {
  return apiGet<PaginatedResponse<Policy>>("/authz/v2/policies", {
    cursor: params?.cursor,
    size: params?.size,
  });
}

export async function getPolicy(policyId: string): Promise<Policy> {
  return apiGet<Policy>(`/authz/v2/policies/${policyId}`);
}

export async function createPolicy(input: CreatePolicyInput): Promise<Policy> {
  return apiPost<Policy>("/authz/v2/policies", input);
}

export async function updatePolicyDraft(
  policyId: string,
  version: number,
  input: UpdatePolicyDraftInput
): Promise<PolicyVersion> {
  return apiPut<PolicyVersion>(`/authz/v2/policies/${policyId}/versions/${version}`, input);
}

export async function publishPolicy(policyId: string, input: PublishPolicyInput): Promise<Policy> {
  return apiPost<Policy>(`/authz/v2/policies/${policyId}/publish`, input);
}
