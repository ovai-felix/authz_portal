"use client";

import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import type {
  ComplianceFramework,
  ComplianceValidation,
  ComplianceScore,
  ComplianceScoreHistory,
  AutoFixResult,
  AutoFixAllResult,
  ValidateAllResult,
} from "@/types/compliance";
import type { PaginatedResponse } from "@/types/pagination";

async function fetchFrameworks(): Promise<{ data: ComplianceFramework[] }> {
  const res = await fetch("/api/authz/v2/compliance/frameworks");
  if (!res.ok) throw new Error("Failed to fetch frameworks");
  return res.json();
}

async function fetchScores(policyId?: string): Promise<{ data: ComplianceScore[] }> {
  const params = new URLSearchParams();
  if (policyId) params.set("policy_id", policyId);
  const res = await fetch(`/api/authz/v2/compliance/scores?${params}`);
  if (!res.ok) throw new Error("Failed to fetch scores");
  return res.json();
}

async function fetchScoreHistory(opts?: {
  policy_id?: string;
  framework_code?: string;
  days?: number;
}): Promise<{ data: ComplianceScoreHistory[] }> {
  const params = new URLSearchParams();
  if (opts?.policy_id) params.set("policy_id", opts.policy_id);
  if (opts?.framework_code) params.set("framework_code", opts.framework_code);
  if (opts?.days) params.set("days", String(opts.days));
  const res = await fetch(`/api/authz/v2/compliance/scores/history?${params}`);
  if (!res.ok) throw new Error("Failed to fetch score history");
  return res.json();
}

async function fetchValidations(cursor?: string, policyId?: string): Promise<PaginatedResponse<ComplianceValidation>> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  if (policyId) params.set("policy_id", policyId);
  params.set("size", "25");
  const res = await fetch(`/api/authz/v2/compliance/validations?${params}`);
  if (!res.ok) throw new Error("Failed to fetch validations");
  return res.json();
}

async function fetchValidation(validationId: string): Promise<ComplianceValidation> {
  const res = await fetch(`/api/authz/v2/compliance/validations/${validationId}`);
  if (!res.ok) throw new Error("Failed to fetch validation");
  return res.json();
}

export function useFrameworks() {
  return useQuery({
    queryKey: ["compliance-frameworks"],
    queryFn: fetchFrameworks,
  });
}

export function useComplianceScores(policyId?: string) {
  return useQuery({
    queryKey: ["compliance-scores", policyId],
    queryFn: () => fetchScores(policyId),
  });
}

export function useScoreHistory(opts?: {
  policy_id?: string;
  framework_code?: string;
  days?: number;
}) {
  return useQuery({
    queryKey: ["compliance-score-history", opts],
    queryFn: () => fetchScoreHistory(opts),
  });
}

export function useValidations(policyId?: string) {
  return useInfiniteQuery({
    queryKey: ["compliance-validations", policyId],
    queryFn: ({ pageParam }) => fetchValidations(pageParam as string | undefined, policyId),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_more ? lastPage.pagination.next_cursor : undefined,
  });
}

export function useValidation(validationId: string) {
  return useQuery({
    queryKey: ["compliance-validations", validationId],
    queryFn: () => fetchValidation(validationId),
    enabled: !!validationId,
  });
}

export function useValidatePolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      policy_id: string;
      framework_code: string;
      definition_yaml: string;
      validated_by?: string;
    }): Promise<ComplianceValidation> => {
      const res = await fetch("/api/authz/v2/compliance/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to validate policy");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["compliance-scores"] });
      queryClient.invalidateQueries({ queryKey: ["compliance-validations"] });
      queryClient.invalidateQueries({ queryKey: ["compliance-score-history"] });
    },
  });
}

export function useValidateAllFrameworks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      policy_id: string;
      definition_yaml: string;
      validated_by?: string;
    }): Promise<ValidateAllResult> => {
      const res = await fetch("/api/authz/v2/compliance/validate-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to validate policy");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["compliance-scores"] });
      queryClient.invalidateQueries({ queryKey: ["compliance-validations"] });
      queryClient.invalidateQueries({ queryKey: ["compliance-score-history"] });
    },
  });
}

export function useAutoFix() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      policy_id: string;
      definition_yaml: string;
      fix_type: string;
      control_id: string;
      applied_by?: string;
    }): Promise<AutoFixResult> => {
      const res = await fetch("/api/authz/v2/compliance/auto-fix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to apply fix");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["compliance-scores"] });
      queryClient.invalidateQueries({ queryKey: ["compliance-validations"] });
    },
  });
}

export function useAutoFixAll() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      policy_id: string;
      definition_yaml: string;
      framework_code?: string;
      applied_by?: string;
    }): Promise<AutoFixAllResult> => {
      const res = await fetch("/api/authz/v2/compliance/auto-fix-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to apply fixes");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["compliance-scores"] });
      queryClient.invalidateQueries({ queryKey: ["compliance-validations"] });
    },
  });
}
