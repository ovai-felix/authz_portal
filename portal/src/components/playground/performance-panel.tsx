"use client";

import { useMemo } from "react";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export function PerformancePanel() {
  const { results } = usePlaygroundStore();

  const chartData = useMemo(() => {
    return results.map((r) => {
      const rbacStep = r.trace.find((t) => t.phase === "rbac");
      const abacStep = r.trace.find((t) => t.phase === "abac");

      return {
        name: r.name.length > 20 ? r.name.slice(0, 20) + "..." : r.name,
        rbac_ms: rbacStep?.duration_us ? rbacStep.duration_us / 1000 : 0,
        abac_ms: abacStep?.duration_us ? abacStep.duration_us / 1000 : 0,
        total_ms: r.duration_ms,
      };
    });
  }, [results]);

  const stats = useMemo(() => {
    if (results.length === 0) return null;

    const durations = results.map((r) => r.duration_ms).sort((a, b) => a - b);
    const p50 = durations[Math.floor(durations.length * 0.5)] ?? 0;
    const p95 = durations[Math.floor(durations.length * 0.95)] ?? 0;
    const p99 = durations[Math.floor(durations.length * 0.99)] ?? 0;
    const avg =
      durations.reduce((sum, d) => sum + d, 0) / durations.length;

    return { p50, p95, p99, avg };
  }, [results]);

  if (results.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        Run a simulation to see performance metrics.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold">Performance Analysis</h3>

      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "Average", value: stats.avg },
            { label: "P50", value: stats.p50 },
            { label: "P95", value: stats.p95 },
            { label: "P99", value: stats.p99 },
          ].map((stat) => (
            <div key={stat.label} className="rounded-md border p-3">
              <div className="text-xs font-medium text-muted-foreground">
                {stat.label}
              </div>
              <div className="text-lg font-semibold">
                {stat.value.toFixed(2)}
                <span className="text-xs font-normal text-muted-foreground">
                  ms
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stacked bar chart */}
      <div className="rounded-md border p-4">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11 }}
              interval={0}
              angle={-30}
              textAnchor="end"
              height={80}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              label={{
                value: "Duration (ms)",
                angle: -90,
                position: "insideLeft",
                style: { fontSize: 11 },
              }}
            />
            <Tooltip
              formatter={(value: number) => `${value.toFixed(3)} ms`}
            />
            <Legend />
            <Bar
              dataKey="rbac_ms"
              stackId="a"
              fill="#3b82f6"
              name="RBAC"
            />
            <Bar
              dataKey="abac_ms"
              stackId="a"
              fill="#8b5cf6"
              name="ABAC"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
