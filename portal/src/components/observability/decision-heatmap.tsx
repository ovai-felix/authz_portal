"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface HeatmapEntry {
  hour: string;
  allow_count: number;
  deny_count: number;
}

interface DecisionHeatmapProps {
  data: HeatmapEntry[];
}

export function DecisionHeatmap({ data }: DecisionHeatmapProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Decision Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center text-sm text-muted-foreground">
            No decision data available for this period.
          </div>
        </CardContent>
      </Card>
    );
  }

  const maxTotal = Math.max(...data.map((d) => d.allow_count + d.deny_count), 1);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Decision Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {data.slice(-24).map((entry, i) => {
            const total = entry.allow_count + entry.deny_count;
            const allowPct = total > 0 ? (entry.allow_count / total) * 100 : 0;
            const widthPct = (total / maxTotal) * 100;
            const hour = new Date(entry.hour).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div key={i} className="flex items-center gap-2 text-xs">
                <span className="w-12 text-muted-foreground">{hour}</span>
                <div className="flex-1 h-4 rounded-sm overflow-hidden bg-muted" style={{ width: `${widthPct}%` }}>
                  <div
                    className="h-full bg-green-500"
                    style={{ width: `${allowPct}%` }}
                  />
                </div>
                <span className="w-16 text-right text-muted-foreground">
                  {total.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-green-500" /> Allow
          </div>
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-muted" /> Deny
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
