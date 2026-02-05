"use client";

import { useState } from "react";
import { useSecurityDashboard, useAnomalies, useAcknowledgeAnomaly } from "@/lib/hooks/use-analytics";
import { AnomalyAlertsFeed } from "@/components/analytics/anomaly-alerts-feed";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useMemo } from "react";

export default function SecurityPage() {
  const [period, setPeriod] = useState("24h");
  const { data: securityData, isLoading: securityLoading } = useSecurityDashboard(period);
  const { data: anomalyData, isLoading: anomalyLoading } = useAnomalies();
  const acknowledge = useAcknowledgeAnomaly();
  const { data: session } = useSession();

  const alerts = useMemo(
    () => anomalyData?.pages?.flatMap((p) => p.data) ?? [],
    [anomalyData]
  );

  const handleAcknowledge = (alertId: string) => {
    if (!session?.user?.id) return;
    acknowledge.mutate({ alertId, acknowledgedBy: session.user.id });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/analytics">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Security Monitoring</h1>
        </div>
        <div className="flex gap-1">
          {["24h", "7d", "30d"].map((p) => (
            <Button
              key={p}
              size="sm"
              variant={period === p ? "default" : "outline"}
              onClick={() => setPeriod(p)}
            >
              {p}
            </Button>
          ))}
        </div>
      </div>

      {securityLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : securityData ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {Object.entries(securityData.alert_summary).map(([status, count]) => (
            <Card key={status}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium capitalize">{status}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{count}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {anomalyLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <AnomalyAlertsFeed alerts={alerts} onAcknowledge={handleAcknowledge} />
      )}
    </div>
  );
}
