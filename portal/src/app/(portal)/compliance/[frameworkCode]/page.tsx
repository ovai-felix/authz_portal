"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useComplianceScores, useValidations } from "@/lib/hooks/use-compliance";
import { FrameworkScoreGauge } from "@/components/compliance/framework-score-gauge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemo } from "react";

const FRAMEWORK_NAMES: Record<string, string> = {
  NIST_800_53: "NIST SP 800-53",
  HIPAA: "HIPAA Security Rule",
  FEDRAMP: "FedRAMP",
  SOC2: "SOC 2 Type II",
  GDPR: "GDPR",
  PCI_DSS: "PCI DSS v4.0",
};

export default function FrameworkDetailPage() {
  const params = useParams();
  const frameworkCode = params.frameworkCode as string;

  const { data: scoresData, isLoading: scoresLoading } = useComplianceScores();
  const { data: validationsData, isLoading: validationsLoading } = useValidations();

  const score = useMemo(
    () => scoresData?.data?.find((s) => s.framework_code === frameworkCode),
    [scoresData, frameworkCode]
  );

  const validations = useMemo(
    () =>
      validationsData?.pages
        ?.flatMap((p) => p.data)
        ?.filter((v) => v.framework_code === frameworkCode) ?? [],
    [validationsData, frameworkCode]
  );

  const frameworkName = FRAMEWORK_NAMES[frameworkCode] || frameworkCode;

  if (scoresLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/compliance">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{frameworkName}</h1>
          <p className="text-muted-foreground mt-1">{frameworkCode}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center pt-6">
            <FrameworkScoreGauge
              score={score?.latest_score ?? 0}
              label={score?.compliant ? "Compliant" : "Non-Compliant"}
            />
            <div className="mt-4 text-center text-sm text-muted-foreground">
              <p>{score?.validation_count ?? 0} total validations</p>
              {score?.last_validated && (
                <p>Last: {new Date(score.last_validated).toLocaleString()}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Validations</CardTitle>
          </CardHeader>
          <CardContent>
            {validationsLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : validations.length === 0 ? (
              <p className="text-sm text-muted-foreground">No validations yet.</p>
            ) : (
              <div className="space-y-2">
                {validations.slice(0, 10).map((v) => (
                  <Link
                    key={v.id}
                    href={`/compliance/validations/${v.id}`}
                    className="flex items-center justify-between p-3 rounded-md hover:bg-muted transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium">Score: {v.score}/100</p>
                      <p className="text-xs text-muted-foreground">
                        {v.passed_controls}/{v.total_controls} controls passed
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={v.compliant ? "default" : "destructive"}>
                        {v.compliant ? "Pass" : "Fail"}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(v.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
