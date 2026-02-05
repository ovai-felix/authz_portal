"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useValidation, useAutoFix } from "@/lib/hooks/use-compliance";
import { ComplianceFindingsTable } from "@/components/compliance/compliance-findings-table";
import { AutoFixDialog } from "@/components/compliance/auto-fix-dialog";
import { FrameworkScoreGauge } from "@/components/compliance/framework-score-gauge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import type { ComplianceFinding } from "@/types/compliance";

export default function ValidationDetailPage() {
  const params = useParams();
  const validationId = params.validationId as string;
  const { data: validation, isLoading } = useValidation(validationId);
  const autoFix = useAutoFix();

  const [fixDialogOpen, setFixDialogOpen] = useState(false);
  const [selectedFinding, setSelectedFinding] = useState<ComplianceFinding | null>(null);

  const handleAutoFix = (finding: ComplianceFinding) => {
    setSelectedFinding(finding);
    setFixDialogOpen(true);
  };

  const handleConfirmFix = async () => {
    if (!selectedFinding || !validation) return;
    await autoFix.mutateAsync({
      policy_id: validation.policy_id,
      definition_yaml: validation.definition_yaml || "",
      fix_type: selectedFinding.fix_type || "",
      control_id: selectedFinding.control_id,
    });
    setFixDialogOpen(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!validation) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">Validation not found.</p>
        <Button variant="outline" asChild>
          <Link href="/compliance">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Compliance
          </Link>
        </Button>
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
          <h1 className="text-3xl font-bold tracking-tight">
            Validation: {validation.framework_name}
          </h1>
          <p className="text-muted-foreground mt-1">
            Policy: {validation.policy_id}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col items-center pt-6">
            <FrameworkScoreGauge score={validation.score} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={validation.compliant ? "default" : "destructive"} className="text-lg px-3 py-1">
              {validation.compliant ? "Compliant" : "Non-Compliant"}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Controls Passed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {validation.passed_controls}/{validation.total_controls}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Validated</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{new Date(validation.created_at).toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      {validation.findings && (
        <ComplianceFindingsTable
          findings={validation.findings}
          onAutoFix={handleAutoFix}
        />
      )}

      {selectedFinding && (
        <AutoFixDialog
          open={fixDialogOpen}
          onOpenChange={setFixDialogOpen}
          fixType={selectedFinding.fix_type || ""}
          controlId={selectedFinding.control_id}
          description={selectedFinding.remediation || "Apply auto-fix"}
          originalYaml={validation.definition_yaml || ""}
          fixedYaml="Loading..."
          onConfirm={handleConfirmFix}
          isLoading={autoFix.isPending}
        />
      )}
    </div>
  );
}
