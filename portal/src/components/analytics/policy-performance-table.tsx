"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PolicyPerformance } from "@/types/analytics";

interface PolicyPerformanceTableProps {
  data: PolicyPerformance[];
}

export function PolicyPerformanceTable({ data }: PolicyPerformanceTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Policy Performance</CardTitle>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No policy evaluations recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3 font-medium">Policy</th>
                  <th className="text-left py-2 px-3 font-medium">Evaluations</th>
                  <th className="text-left py-2 px-3 font-medium">Avg Latency</th>
                  <th className="text-left py-2 px-3 font-medium">P95 Latency</th>
                  <th className="text-left py-2 px-3 font-medium">Cache Hit</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row.policy_id} className="border-b last:border-0">
                    <td className="py-2 px-3">
                      <p className="font-medium">{row.policy_name}</p>
                      <p className="text-xs text-muted-foreground">{row.policy_id}</p>
                    </td>
                    <td className="py-2 px-3">{row.eval_count.toLocaleString()}</td>
                    <td className="py-2 px-3">
                      <Badge variant={row.avg_latency < 50 ? "default" : "secondary"}>
                        {row.avg_latency}ms
                      </Badge>
                    </td>
                    <td className="py-2 px-3">
                      <Badge variant={row.p95_latency < 100 ? "default" : "destructive"}>
                        {row.p95_latency}ms
                      </Badge>
                    </td>
                    <td className="py-2 px-3">{row.cache_hit_rate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
