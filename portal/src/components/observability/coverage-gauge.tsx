"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CoverageGaugeProps {
  data: {
    coverage_percent: number;
    total_endpoints: number;
    instrumented_endpoints: number;
    decision_events_24h: number;
    unique_resources_observed: number;
  };
}

export function CoverageGauge({ data }: CoverageGaugeProps) {
  const color =
    data.coverage_percent >= 90
      ? "text-green-600"
      : data.coverage_percent >= 70
      ? "text-yellow-600"
      : "text-red-600";

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Observability Coverage
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-bold ${color}`}>{data.coverage_percent}%</div>
        <div className="mt-1 mb-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${data.coverage_percent}%` }}
            />
          </div>
        </div>
        <div className="space-y-1 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Endpoints</span>
            <span className="font-medium">
              {data.instrumented_endpoints}/{data.total_endpoints}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Decision events (24h)</span>
            <span className="font-medium">{data.decision_events_24h.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Unique resources</span>
            <span className="font-medium">{data.unique_resources_observed}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
