import { apiGet, apiPost, apiDelete } from "./client";
import type { Assignment, AssignRoleInput, RemoveAssignmentInput } from "@/types/api";
import type { PaginatedResponse, PaginationParams } from "@/types/pagination";

export async function listAssignments(
  roleId: string,
  params?: PaginationParams
): Promise<PaginatedResponse<Assignment>> {
  return apiGet<PaginatedResponse<Assignment>>(`/authz/v2/roles/${roleId}/assignments`, {
    cursor: params?.cursor,
    size: params?.size,
  });
}

export async function assignRole(input: AssignRoleInput): Promise<Assignment> {
  return apiPost<Assignment>("/authz/v2/roles/assignments", input);
}

export async function removeAssignment(input: RemoveAssignmentInput): Promise<void> {
  return apiDelete("/authz/v2/roles/assignments", input);
}
