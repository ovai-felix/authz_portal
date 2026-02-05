"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { ComplianceFinding } from "@/types/compliance";
import { cn } from "@/lib/utils";
import { Wrench, CheckCircle, XCircle, AlertTriangle, MinusCircle } from "lucide-react";

const severityVariant: Record<string, "default" | "destructive" | "outline" | "secondary"> = {
  critical: "destructive",
  high: "destructive",
  medium: "secondary",
  low: "outline",
};

const statusIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  pass: CheckCircle,
  fail: XCircle,
  warning: AlertTriangle,
  not_applicable: MinusCircle,
};

interface ComplianceFindingsTableProps {
  findings: ComplianceFinding[];
  onAutoFix?: (finding: ComplianceFinding) => void;
}

export function ComplianceFindingsTable({
  findings,
  onAutoFix,
}: ComplianceFindingsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Findings ({findings.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-3 font-medium">Status</th>
                <th className="text-left py-2 px-3 font-medium">Control</th>
                <th className="text-left py-2 px-3 font-medium">Severity</th>
                <th className="text-left py-2 px-3 font-medium">Message</th>
                <th className="text-left py-2 px-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {findings.map((finding) => {
                const StatusIcon = statusIcons[finding.status] || MinusCircle;
                return (
                  <tr key={finding.id || finding.control_id} className="border-b last:border-0">
                    <td className="py-2 px-3">
                      <StatusIcon
                        className={cn(
                          "h-5 w-5",
                          finding.status === "pass" && "text-green-500",
                          finding.status === "fail" && "text-red-500",
                          finding.status === "warning" && "text-yellow-500",
                          finding.status === "not_applicable" && "text-gray-400"
                        )}
                      />
                    </td>
                    <td className="py-2 px-3">
                      <div className="font-medium">{finding.control_id}</div>
                      <div className="text-xs text-muted-foreground">{finding.control_title}</div>
                    </td>
                    <td className="py-2 px-3">
                      <Badge variant={severityVariant[finding.severity]}>
                        {finding.severity}
                      </Badge>
                    </td>
                    <td className="py-2 px-3 max-w-md">
                      <p className="truncate">{finding.message}</p>
                      {finding.remediation && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          Fix: {finding.remediation}
                        </p>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      {finding.auto_fixable && finding.status === "fail" && onAutoFix && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onAutoFix(finding)}
                        >
                          <Wrench className="h-3 w-3 mr-1" />
                          Auto-Fix
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
