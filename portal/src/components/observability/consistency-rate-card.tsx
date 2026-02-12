"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ConsistencyRateCardProps {
  data: {
    rate_percent: number;
    total_evaluations: number;
    consistent_evaluations: number;
    shadow_comparisons: number;
    period: string;
  };
}

export function ConsistencyRateCard({ data }: ConsistencyRateCardProps) {
  const color =
    data.rate_percent >= 99
      ? "text-green-600"
      : data.rate_percent >= 95
      ? "text-yellow-600"
      : "text-red-600";

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Policy Evaluation Consistency
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-bold ${color}`}>{data.rate_percent}%</div>
        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Total evaluations</span>
            <span className="font-medium">{data.total_evaluations.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Consistent</span>
            <span className="font-medium">{data.consistent_evaluations.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Shadow comparisons</span>
            <span className="font-medium">{data.shadow_comparisons.toLocaleString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
