"use client";

import { useComplianceScores, useScoreHistory } from "@/lib/hooks/use-compliance";
import { ComplianceOverviewCards } from "@/components/compliance/compliance-overview-cards";
import { ComplianceScoreChart } from "@/components/compliance/compliance-score-chart";
import { Skeleton } from "@/components/ui/skeleton";

export default function CompliancePage() {
  const { data: scoresData, isLoading: scoresLoading } = useComplianceScores();
  const { data: historyData, isLoading: historyLoading } = useScoreHistory({ days: 30 });

  const scores = scoresData?.data ?? [];
  const history = historyData?.data ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Compliance</h1>
        <p className="text-muted-foreground mt-1">
          Monitor compliance across 6 regulatory frameworks.
        </p>
      </div>

      {scoresLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : (
        <ComplianceOverviewCards scores={scores} />
      )}

      {historyLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <ComplianceScoreChart history={history} />
      )}
    </div>
  );
}
