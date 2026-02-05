"use client";

import { useState } from "react";
import { useExecutiveDashboard } from "@/lib/hooks/use-analytics";
import { ExecutiveDashboardCards } from "@/components/analytics/executive-dashboard";
import { AllowDenyPieChart } from "@/components/analytics/allow-deny-pie-chart";
import { TopDeniedResourcesTable } from "@/components/analytics/top-denied-resources-table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export default function AnalyticsPage() {
  const [period, setPeriod] = useState("24h");
  const { data, isLoading, isError } = useExecutiveDashboard(period);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground mt-1">Executive dashboard overview.</p>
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

      {isError ? (
        <p className="text-sm text-muted-foreground">
          Failed to load analytics data. The analytics service may be unavailable.
        </p>
      ) : isLoading || !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      ) : (
        <>
          <ExecutiveDashboardCards data={data} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <AllowDenyPieChart data={data} />
            <TopDeniedResourcesTable resources={data.top_denied} />
          </div>
        </>
      )}
    </div>
  );
}
