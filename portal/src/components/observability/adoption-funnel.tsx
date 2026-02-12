"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AdoptionFunnelProps {
  data: {
    rate_percent: number;
    total_services: number;
    integrated_services: number;
    sdk_versions: Record<string, number>;
    template_usage_count: number;
    playground_sessions_7d: number;
  };
}

export function AdoptionFunnel({ data }: AdoptionFunnelProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Voluntary Adoption Rate
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-primary">{data.rate_percent}%</div>
        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Integrated services</span>
            <span className="font-medium">
              {data.integrated_services}/{data.total_services}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Template usage</span>
            <span className="font-medium">{data.template_usage_count}</span>
          </div>
          <div className="flex justify-between">
            <span>Playground sessions (7d)</span>
            <span className="font-medium">{data.playground_sessions_7d}</span>
          </div>
        </div>

        {Object.keys(data.sdk_versions).length > 0 && (
          <div className="mt-3">
            <span className="text-xs font-medium">SDK Versions:</span>
            <div className="mt-1 flex flex-wrap gap-1">
              {Object.entries(data.sdk_versions).map(([ver, count]) => (
                <Badge key={ver} variant="outline" className="text-[10px]">
                  {ver}: {count}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
