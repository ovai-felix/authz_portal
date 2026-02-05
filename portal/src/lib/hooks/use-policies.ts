"use client";

import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import type { Policy, PolicyVersion, CreatePolicyInput, UpdatePolicyDraftInput, PublishPolicyInput } from "@/types/api";
import type { PaginatedResponse } from "@/types/pagination";

async function fetchPolicies(cursor?: string): Promise<PaginatedResponse<Policy>> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  params.set("size", "25");
  const res = await fetch(`/api/authz/v2/policies?${params}`);
  if (!res.ok) throw new Error("Failed to fetch policies");
  return res.json();
}

async function fetchPolicy(policyId: string): Promise<Policy> {
  const res = await fetch(`/api/authz/v2/policies/${policyId}`);
  if (!res.ok) throw new Error("Failed to fetch policy");
  return res.json();
}

export function usePolicies() {
  return useInfiniteQuery({
    queryKey: ["policies"],
    queryFn: ({ pageParam }) => fetchPolicies(pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_more ? lastPage.pagination.next_cursor : undefined,
  });
}

export function usePolicy(policyId: string) {
  return useQuery({
    queryKey: ["policies", policyId],
    queryFn: () => fetchPolicy(policyId),
    enabled: !!policyId,
  });
}

export function useCreatePolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreatePolicyInput): Promise<Policy> => {
      const res = await fetch("/api/authz/v2/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to create policy");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policies"] });
    },
  });
}

export function useUpdatePolicyDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      policyId,
      version,
      input,
    }: {
      policyId: string;
      version: number;
      input: UpdatePolicyDraftInput;
    }): Promise<PolicyVersion> => {
      const res = await fetch(
        `/api/authz/v2/policies/${policyId}/versions/${version}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        }
      );
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to update draft");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["policies", variables.policyId] });
      queryClient.invalidateQueries({ queryKey: ["policies"] });
    },
  });
}

export function usePublishPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      policyId,
      input,
    }: {
      policyId: string;
      input: PublishPolicyInput;
    }): Promise<Policy> => {
      const res = await fetch(`/api/authz/v2/policies/${policyId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to publish policy");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["policies", variables.policyId] });
      queryClient.invalidateQueries({ queryKey: ["policies"] });
    },
  });
}
