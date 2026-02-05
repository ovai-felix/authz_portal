"use client";

import { useState } from "react";
import { usePolicyPerformance } from "@/lib/hooks/use-analytics";
import { PolicyPerformanceTable } from "@/components/analytics/policy-performance-table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PerformancePage() {
  const [period, setPeriod] = useState("24h");
  const { data, isLoading } = usePolicyPerformance(period);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/analytics">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Policy Performance</h1>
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

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <PolicyPerformanceTable data={data?.data ?? []} />
      )}
    </div>
  );
}
