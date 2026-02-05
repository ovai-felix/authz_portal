export interface ExecutiveDashboard {
  total_requests: number;
  allowed_requests: number;
  denied_requests: number;
  allow_rate: number;
  p95_latency: number;
  availability: number;
  top_denied: Array<{ resource: string; count: number }>;
}

export interface PolicyPerformance {
  policy_id: string;
  policy_name: string;
  eval_count: number;
  avg_latency: number;
  p95_latency: number;
  cache_hit_rate: number;
}

export interface SecurityDashboard {
  alert_summary: {
    open: number;
    acknowledged: number;
    investigating: number;
    resolved: number;
  };
  unusual_patterns: Array<{
    pattern: string;
    count: number;
    last_seen: string;
  }>;
  recent_deployments: Array<{
    policy_id: string;
    deployed_at: string;
    deployed_by: string;
  }>;
}

export interface AnomalyAlert {
  id: string;
  alert_type: string;
  severity: "critical" | "high" | "medium" | "low";
  title: string;
  description: string;
  risk_score: number;
  status: "open" | "acknowledged" | "investigating" | "resolved" | "false_positive";
  metadata: Record<string, unknown>;
  acknowledged_by?: string | null;
  acknowledged_at?: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  resolution_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsMetric {
  id: string;
  tenant_id: string;
  metric_name: string;
  metric_value: number;
  dimensions: Record<string, unknown>;
  bucket_start: string;
  bucket_size: string;
  created_at: string;
}

export interface DecisionMetrics {
  total: number;
  allowed: number;
  denied: number;
  allow_rate: number;
}

export interface PerformanceMetrics {
  p95_latency: number;
  availability: number;
  total_requests: number;
}
