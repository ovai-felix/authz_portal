import { apiGet, apiPost } from "./client";
import type {
  ExecutiveDashboard,
  PolicyPerformance,
  SecurityDashboard,
  AnomalyAlert,
  AnalyticsMetric,
  DecisionMetrics,
  PerformanceMetrics,
} from "@/types/analytics";
import type { PaginatedResponse } from "@/types/pagination";

export async function getExecutiveDashboard(period?: string): Promise<ExecutiveDashboard> {
  return apiGet<ExecutiveDashboard>("/authz/v2/analytics/dashboards/executive", { period });
}

export async function getPolicyPerformance(period?: string): Promise<{ data: PolicyPerformance[] }> {
  return apiGet<{ data: PolicyPerformance[] }>("/authz/v2/analytics/dashboards/policy-performance", { period });
}

export async function getSecurityDashboard(period?: string): Promise<SecurityDashboard> {
  return apiGet<SecurityDashboard>("/authz/v2/analytics/dashboards/security", { period });
}

export async function listAnomalies(params?: {
  cursor?: string;
  size?: number;
  status?: string;
  severity?: string;
}): Promise<PaginatedResponse<AnomalyAlert>> {
  return apiGet<PaginatedResponse<AnomalyAlert>>("/authz/v2/analytics/anomalies", params as Record<string, string | number | undefined>);
}

export async function getAnomaly(alertId: string): Promise<AnomalyAlert> {
  return apiGet<AnomalyAlert>(`/authz/v2/analytics/anomalies/${alertId}`);
}

export async function acknowledgeAnomaly(alertId: string, acknowledgedBy: string): Promise<AnomalyAlert> {
  return apiPost<AnomalyAlert>(`/authz/v2/analytics/anomalies/${alertId}/acknowledge`, {
    acknowledged_by: acknowledgedBy,
  });
}

export async function resolveAnomaly(alertId: string, input: {
  resolved_by: string;
  status?: string;
  resolution_notes?: string;
}): Promise<AnomalyAlert> {
  return apiPost<AnomalyAlert>(`/authz/v2/analytics/anomalies/${alertId}/resolve`, input);
}

export async function getMetrics(params?: {
  metric_name?: string;
  from?: string;
  to?: string;
  limit?: number;
}): Promise<{ data: AnalyticsMetric[] }> {
  return apiGet<{ data: AnalyticsMetric[] }>("/authz/v2/analytics/metrics", params as Record<string, string | number | undefined>);
}

export async function getDecisions(period?: string): Promise<DecisionMetrics> {
  return apiGet<DecisionMetrics>("/authz/v2/analytics/decisions", { period });
}

export async function getPerformance(period?: string): Promise<PerformanceMetrics> {
  return apiGet<PerformanceMetrics>("/authz/v2/analytics/performance", { period });
}
