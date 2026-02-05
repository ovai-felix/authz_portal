"use client";

import { useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import type { Assignment, AssignRoleInput, RemoveAssignmentInput } from "@/types/api";
import type { PaginatedResponse } from "@/types/pagination";

async function fetchAssignments(roleId: string, cursor?: string): Promise<PaginatedResponse<Assignment>> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  params.set("size", "25");
  const res = await fetch(`/api/authz/v2/roles/${roleId}/assignments?${params}`);
  if (!res.ok) throw new Error("Failed to fetch assignments");
  return res.json();
}

export function useAssignments(roleId: string) {
  return useInfiniteQuery({
    queryKey: ["assignments", roleId],
    queryFn: ({ pageParam }) => fetchAssignments(roleId, pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_more ? lastPage.pagination.next_cursor : undefined,
    enabled: !!roleId,
  });
}

export function useAssignRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AssignRoleInput): Promise<Assignment> => {
      const res = await fetch("/api/authz/v2/roles/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to assign role");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["assignments", variables.role_id] });
    },
  });
}

export function useRemoveAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RemoveAssignmentInput): Promise<void> => {
      const res = await fetch("/api/authz/v2/roles/assignments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to remove assignment");
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["assignments", variables.role_id] });
    },
  });
}
