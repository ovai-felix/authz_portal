"use client";

import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import type {
  ExecutiveDashboard,
  PolicyPerformance,
  SecurityDashboard,
  AnomalyAlert,
} from "@/types/analytics";
import type { PaginatedResponse } from "@/types/pagination";

async function fetchExecutiveDashboard(period: string): Promise<ExecutiveDashboard> {
  const res = await fetch(`/api/authz/v2/analytics/dashboards/executive?period=${period}`);
  if (!res.ok) throw new Error("Failed to fetch executive dashboard");
  return res.json();
}

async function fetchPolicyPerformance(period: string): Promise<{ data: PolicyPerformance[] }> {
  const res = await fetch(`/api/authz/v2/analytics/dashboards/policy-performance?period=${period}`);
  if (!res.ok) throw new Error("Failed to fetch policy performance");
  return res.json();
}

async function fetchSecurityDashboard(period: string): Promise<SecurityDashboard> {
  const res = await fetch(`/api/authz/v2/analytics/dashboards/security?period=${period}`);
  if (!res.ok) throw new Error("Failed to fetch security dashboard");
  return res.json();
}

async function fetchAnomalies(
  cursor?: string,
  status?: string,
  severity?: string
): Promise<PaginatedResponse<AnomalyAlert>> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  if (status) params.set("status", status);
  if (severity) params.set("severity", severity);
  params.set("size", "25");
  const res = await fetch(`/api/authz/v2/analytics/anomalies?${params}`);
  if (!res.ok) throw new Error("Failed to fetch anomalies");
  return res.json();
}

async function fetchAnomaly(alertId: string): Promise<AnomalyAlert> {
  const res = await fetch(`/api/authz/v2/analytics/anomalies/${alertId}`);
  if (!res.ok) throw new Error("Failed to fetch anomaly");
  return res.json();
}

export function useExecutiveDashboard(period: string = "24h") {
  return useQuery({
    queryKey: ["analytics-executive", period],
    queryFn: () => fetchExecutiveDashboard(period),
    refetchInterval: 30000,
  });
}

export function usePolicyPerformance(period: string = "24h") {
  return useQuery({
    queryKey: ["analytics-policy-performance", period],
    queryFn: () => fetchPolicyPerformance(period),
  });
}

export function useSecurityDashboard(period: string = "24h") {
  return useQuery({
    queryKey: ["analytics-security", period],
    queryFn: () => fetchSecurityDashboard(period),
    refetchInterval: 30000,
  });
}

export function useAnomalies(status?: string, severity?: string) {
  return useInfiniteQuery({
    queryKey: ["analytics-anomalies", status, severity],
    queryFn: ({ pageParam }) =>
      fetchAnomalies(pageParam as string | undefined, status, severity),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_more ? lastPage.pagination.next_cursor : undefined,
  });
}

export function useAnomaly(alertId: string) {
  return useQuery({
    queryKey: ["analytics-anomalies", alertId],
    queryFn: () => fetchAnomaly(alertId),
    enabled: !!alertId,
  });
}

export function useAcknowledgeAnomaly() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      alertId,
      acknowledgedBy,
    }: {
      alertId: string;
      acknowledgedBy: string;
    }): Promise<AnomalyAlert> => {
      const res = await fetch(`/api/authz/v2/analytics/anomalies/${alertId}/acknowledge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acknowledged_by: acknowledgedBy }),
      });
      if (!res.ok) throw new Error("Failed to acknowledge anomaly");
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["analytics-anomalies"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-anomalies", variables.alertId] });
      queryClient.invalidateQueries({ queryKey: ["analytics-security"] });
    },
  });
}

export function useResolveAnomaly() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      alertId,
      resolvedBy,
      status,
      resolutionNotes,
    }: {
      alertId: string;
      resolvedBy: string;
      status?: string;
      resolutionNotes?: string;
    }): Promise<AnomalyAlert> => {
      const res = await fetch(`/api/authz/v2/analytics/anomalies/${alertId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resolved_by: resolvedBy,
          status: status || "resolved",
          resolution_notes: resolutionNotes,
        }),
      });
      if (!res.ok) throw new Error("Failed to resolve anomaly");
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["analytics-anomalies"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-anomalies", variables.alertId] });
      queryClient.invalidateQueries({ queryKey: ["analytics-security"] });
    },
  });
}
