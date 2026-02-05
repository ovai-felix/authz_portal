"use client";

import type { OptimizationReport as Report } from "@/types/ai";
import { AiCostBadge } from "@/components/ai/ai-cost-badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertTriangle, Copy as CopyIcon, Lightbulb, ShieldAlert } from "lucide-react";

interface OptimizationReportProps {
  report: Report;
}

function riskColor(score: number): string {
  if (score >= 75) return "text-red-500";
  if (score >= 50) return "text-orange-500";
  if (score >= 25) return "text-yellow-500";
  return "text-green-500";
}

function riskBg(score: number): string {
  if (score >= 75) return "bg-red-500";
  if (score >= 50) return "bg-orange-500";
  if (score >= 25) return "bg-yellow-500";
  return "bg-green-500";
}

export function OptimizationReportView({ report }: OptimizationReportProps) {
  return (
    <div className="space-y-6">
      {/* Risk Score */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Risk Assessment</CardTitle>
            <AiCostBadge usage={report.usage} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className={cn("text-4xl font-bold", riskColor(report.risk_score))}>
              {report.risk_score}
            </div>
            <div className="flex-1">
              <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all", riskBg(report.risk_score))}
                  style={{ width: `${report.risk_score}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {report.risk_score >= 75
                  ? "High risk — immediate attention recommended"
                  : report.risk_score >= 50
                  ? "Moderate risk — review recommended"
                  : report.risk_score >= 25
                  ? "Low risk — minor improvements possible"
                  : "Minimal risk — policies look good"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conflicts */}
      {report.conflicts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-destructive" />
              Conflicts ({report.conflicts.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.conflicts.map((c, i) => (
              <div key={i} className="rounded-md border p-3 space-y-1">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      c.severity === "critical" || c.severity === "high"
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    {c.severity}
                  </Badge>
                  <span className="text-sm font-medium">{c.description}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Policies: {c.policy_ids.join(", ")}
                </p>
                <p className="text-xs">{c.recommendation}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Redundancies */}
      {report.redundancies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CopyIcon className="h-5 w-5 text-orange-500" />
              Redundancies ({report.redundancies.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.redundancies.map((r, i) => (
              <div key={i} className="rounded-md border p-3 space-y-1">
                <span className="text-sm font-medium">{r.description}</span>
                <p className="text-xs text-muted-foreground">
                  Policies: {r.policy_ids.join(", ")}
                </p>
                <p className="text-xs">{r.recommendation}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Suggestions */}
      {report.suggestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-500" />
              Suggestions ({report.suggestions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.suggestions.map((s, i) => (
              <div key={i} className="rounded-md border p-3 space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{s.category}</Badge>
                  <Badge
                    variant={s.priority === "high" ? "destructive" : "secondary"}
                  >
                    {s.priority}
                  </Badge>
                  <span className="text-sm font-medium">{s.description}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Affected: {s.affected_policies.join(", ")}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
