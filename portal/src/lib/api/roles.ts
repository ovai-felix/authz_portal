import { apiGet, apiPost, apiPut } from "./client";
import type { Role, RolePermission, CreateRoleInput, UpdateRoleInput } from "@/types/api";
import type { PaginatedResponse, PaginationParams } from "@/types/pagination";

export async function listRoles(params?: PaginationParams): Promise<PaginatedResponse<Role>> {
  return apiGet<PaginatedResponse<Role>>("/authz/v2/roles", {
    cursor: params?.cursor,
    size: params?.size,
  });
}

export async function getRole(roleId: string): Promise<Role> {
  return apiGet<Role>(`/authz/v2/roles/${roleId}`);
}

export async function createRole(input: CreateRoleInput): Promise<Role> {
  return apiPost<Role>("/authz/v2/roles", input);
}

export async function updateRole(roleId: string, input: UpdateRoleInput): Promise<Role> {
  return apiPut<Role>(`/authz/v2/roles/${roleId}`, input);
}

export async function replacePermissions(
  roleId: string,
  permissions: Array<{ permission_id: string; scope?: string }>
): Promise<{ role_id: string; permissions: RolePermission[] }> {
  return apiPut(`/authz/v2/roles/${roleId}/permissions`, { permissions });
}
