"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { ConsistencyRateCard } from "@/components/observability/consistency-rate-card";
import { CoverageGauge } from "@/components/observability/coverage-gauge";
import { AdoptionFunnel } from "@/components/observability/adoption-funnel";
import { ShadowModeComparison } from "@/components/observability/shadow-mode-comparison";
import { DecisionHeatmap } from "@/components/observability/decision-heatmap";

async function fetchObservabilityMetrics(period: string) {
  const res = await fetch(`/api/authz/v2/analytics/observability?period=${period}`);
  if (!res.ok) throw new Error("Failed to fetch observability metrics");
  return res.json();
}

const periodOptions = [
  { value: "24h", label: "Last 24 Hours" },
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
];

export default function ObservabilityPage() {
  const [period, setPeriod] = useState("24h");

  const { data, isLoading } = useQuery({
    queryKey: ["observability", period],
    queryFn: () => fetchObservabilityMetrics(period),
    refetchInterval: 30000,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Observability</h1>
          <p className="text-muted-foreground">
            Unified view of authorization platform health and adoption
          </p>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          {periodOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {isLoading || !data ? (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : (
        <>
          {/* North Star Metrics */}
          <div className="grid gap-4 md:grid-cols-3">
            <ConsistencyRateCard data={data.consistency_rate} />
            <CoverageGauge data={data.observability_coverage} />
            <AdoptionFunnel data={data.adoption_rate} />
          </div>

          {/* Summary Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-lg border p-4">
              <div className="text-2xl font-bold">
                {data.summary.total_decisions_24h.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground">Total Decisions</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-2xl font-bold">{data.summary.avg_latency_ms}ms</div>
              <div className="text-xs text-muted-foreground">Avg Latency</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-2xl font-bold">{data.summary.p95_latency_ms}ms</div>
              <div className="text-xs text-muted-foreground">P95 Latency</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-2xl font-bold">{data.summary.deny_rate_percent}%</div>
              <div className="text-xs text-muted-foreground">Deny Rate</div>
            </div>
          </div>

          {/* Shadow Mode + Heatmap */}
          <div className="grid gap-4 md:grid-cols-2">
            <ShadowModeComparison
              activePolicies={data.summary.active_policies}
              shadowPolicies={data.summary.shadow_policies}
              shadowComparisons={data.consistency_rate.shadow_comparisons}
              consistencyRate={data.consistency_rate.rate_percent}
            />
            <div className="rounded-lg border p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-2xl font-bold">{data.summary.graph_nodes}</div>
                  <div className="text-xs text-muted-foreground">Graph Nodes</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">{data.summary.catalog_entries}</div>
                  <div className="text-xs text-muted-foreground">Catalog Entries</div>
                </div>
              </div>
            </div>
          </div>

          {/* Decision Activity Heatmap */}
          <DecisionHeatmap data={data.decision_heatmap} />
        </>
      )}
    </div>
  );
}
