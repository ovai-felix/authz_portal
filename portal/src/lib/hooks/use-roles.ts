"use client";

import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import type { Role, CreateRoleInput, UpdateRoleInput, RolePermission } from "@/types/api";
import type { PaginatedResponse } from "@/types/pagination";

async function fetchRoles(cursor?: string): Promise<PaginatedResponse<Role>> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  params.set("size", "25");
  const res = await fetch(`/api/authz/v2/roles?${params}`);
  if (!res.ok) throw new Error("Failed to fetch roles");
  return res.json();
}

async function fetchRole(roleId: string): Promise<Role> {
  const res = await fetch(`/api/authz/v2/roles/${roleId}`);
  if (!res.ok) throw new Error("Failed to fetch role");
  return res.json();
}

export function useRoles() {
  return useInfiniteQuery({
    queryKey: ["roles"],
    queryFn: ({ pageParam }) => fetchRoles(pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_more ? lastPage.pagination.next_cursor : undefined,
  });
}

export function useRole(roleId: string) {
  return useQuery({
    queryKey: ["roles", roleId],
    queryFn: () => fetchRole(roleId),
    enabled: !!roleId,
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateRoleInput): Promise<Role> => {
      const res = await fetch("/api/authz/v2/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to create role");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      roleId,
      input,
    }: {
      roleId: string;
      input: UpdateRoleInput;
    }): Promise<Role> => {
      const res = await fetch(`/api/authz/v2/roles/${roleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to update role");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["roles", variables.roleId] });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useReplacePermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      roleId,
      permissions,
    }: {
      roleId: string;
      permissions: Array<{ permission_id: string; scope?: string }>;
    }): Promise<{ role_id: string; permissions: RolePermission[] }> => {
      const res = await fetch(`/api/authz/v2/roles/${roleId}/permissions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to update permissions");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["roles", variables.roleId] });
    },
  });
}
