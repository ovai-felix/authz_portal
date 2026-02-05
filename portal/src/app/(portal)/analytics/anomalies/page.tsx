"use client";

import { useState, useMemo } from "react";
import { useAnomalies, useAcknowledgeAnomaly, useResolveAnomaly } from "@/lib/hooks/use-analytics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskScoreIndicator } from "@/components/analytics/risk-score-indicator";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const severityVariant: Record<string, "default" | "destructive" | "secondary" | "outline"> = {
  critical: "destructive",
  high: "destructive",
  medium: "secondary",
  low: "outline",
};

export default function AnomaliesPage() {
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const { data, isLoading } = useAnomalies(statusFilter);
  const acknowledge = useAcknowledgeAnomaly();
  const resolve = useResolveAnomaly();
  const { data: session } = useSession();

  const alerts = useMemo(
    () => data?.pages?.flatMap((p) => p.data) ?? [],
    [data]
  );

  const userId = session?.user?.id || "";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/analytics">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Anomaly Alerts</h1>
        </div>
        <div className="flex gap-1">
          {[undefined, "open", "acknowledged", "resolved"].map((s) => (
            <Button
              key={s || "all"}
              size="sm"
              variant={statusFilter === s ? "default" : "outline"}
              onClick={() => setStatusFilter(s)}
            >
              {s || "All"}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No anomaly alerts found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <Card key={alert.id}>
              <CardContent className="flex items-start gap-4 py-4">
                <RiskScoreIndicator score={alert.risk_score} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={severityVariant[alert.severity]}>{alert.severity}</Badge>
                    <Badge variant="outline">{alert.status}</Badge>
                    <span className="text-xs text-muted-foreground">{alert.alert_type}</span>
                  </div>
                  <p className="font-medium">{alert.title}</p>
                  <p className="text-sm text-muted-foreground">{alert.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(alert.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  {alert.status === "open" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => acknowledge.mutate({ alertId: alert.id, acknowledgedBy: userId })}
                      disabled={acknowledge.isPending}
                    >
                      Acknowledge
                    </Button>
                  )}
                  {["open", "acknowledged", "investigating"].includes(alert.status) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => resolve.mutate({ alertId: alert.id, resolvedBy: userId })}
                      disabled={resolve.isPending}
                    >
                      Resolve
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
