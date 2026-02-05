"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ComplianceScore } from "@/types/compliance";
import { cn } from "@/lib/utils";
import Link from "next/link";

function ScoreGauge({ score, size = 80 }: { score: number; size?: number }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const color = score >= 80 ? "text-green-500" : score >= 60 ? "text-yellow-500" : "text-red-500";

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-muted/20"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          strokeLinecap="round"
          className={color}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("text-lg font-bold", color)}>{score}</span>
      </div>
    </div>
  );
}

interface ComplianceOverviewCardsProps {
  scores: ComplianceScore[];
}

export function ComplianceOverviewCards({ scores }: ComplianceOverviewCardsProps) {
  const frameworks = [
    { code: "NIST_800_53", label: "NIST 800-53" },
    { code: "HIPAA", label: "HIPAA" },
    { code: "FEDRAMP", label: "FedRAMP" },
    { code: "SOC2", label: "SOC 2" },
    { code: "GDPR", label: "GDPR" },
    { code: "PCI_DSS", label: "PCI DSS" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {frameworks.map((fw) => {
        const score = scores.find((s) => s.framework_code === fw.code);
        return (
          <Link key={fw.code} href={`/compliance/${fw.code}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{fw.label}</CardTitle>
                <Badge variant={score?.compliant ? "default" : "destructive"}>
                  {score?.compliant ? "Compliant" : "Non-Compliant"}
                </Badge>
              </CardHeader>
              <CardContent className="flex items-center gap-4">
                <ScoreGauge score={score?.latest_score ?? 0} />
                <div className="text-sm text-muted-foreground">
                  {score ? (
                    <>
                      <p>{score.validation_count} validations</p>
                      <p className="text-xs mt-1">
                        Last: {new Date(score.last_validated).toLocaleDateString()}
                      </p>
                    </>
                  ) : (
                    <p>Not yet validated</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
