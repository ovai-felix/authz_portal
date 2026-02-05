"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { useValidateAllFrameworks } from "@/lib/hooks/use-compliance";
import { ROUTES } from "@/lib/constants";
import type { ValidateAllResult } from "@/types/compliance";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ValidateComplianceDialogProps {
  policyId: string;
  definitionYaml: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ValidateComplianceDialog({
  policyId,
  definitionYaml,
  open,
  onOpenChange,
}: ValidateComplianceDialogProps) {
  const validateAll = useValidateAllFrameworks();
  const [results, setResults] = useState<ValidateAllResult | null>(null);

  function handleValidate() {
    validateAll.mutate(
      {
        policy_id: policyId,
        definition_yaml: definitionYaml,
      },
      {
        onSuccess: (data) => {
          setResults(data);
        },
      }
    );
  }

  function handleClose(nextOpen: boolean) {
    if (!nextOpen) {
      setResults(null);
      validateAll.reset();
    }
    onOpenChange(nextOpen);
  }

  const overallCompliant = results?.results.every((r) => r.compliant) ?? false;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Compliance Validation</DialogTitle>
          <DialogDescription>
            Validate this policy against all compliance frameworks.
          </DialogDescription>
        </DialogHeader>

        {!results && !validateAll.isPending && (
          <div className="py-4 text-sm text-muted-foreground">
            This will validate the current policy definition against NIST 800-53,
            HIPAA, FedRAMP, SOC 2, GDPR, and PCI DSS frameworks.
          </div>
        )}

        {validateAll.isPending && (
          <div className="flex items-center justify-center py-8 gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Validating against all frameworks...</span>
          </div>
        )}

        {validateAll.isError && (
          <div className="py-4 text-sm text-destructive">
            {validateAll.error.message}
          </div>
        )}

        {results && (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {results.results.map((r) => {
              const totalFindings =
                r.findings_summary.critical +
                r.findings_summary.high +
                r.findings_summary.medium +
                r.findings_summary.low;
              return (
                <Link
                  key={r.framework_code}
                  href={ROUTES.COMPLIANCE_VALIDATION(r.id)}
                  className="block"
                >
                  <div className="flex items-center justify-between rounded-md border p-3 hover:bg-accent transition-colors">
                    <div className="flex items-center gap-3">
                      {r.compliant ? (
                        <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive shrink-0" />
                      )}
                      <div>
                        <div className="font-medium text-sm">
                          {r.framework_name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {r.passed_controls}/{r.total_controls} controls passed
                          {totalFindings > 0 && (
                            <span className="ml-2">
                              {r.findings_summary.critical > 0 && (
                                <Badge variant="destructive" className="ml-1 text-[10px] px-1 py-0">
                                  {r.findings_summary.critical} critical
                                </Badge>
                              )}
                              {r.findings_summary.high > 0 && (
                                <Badge variant="destructive" className="ml-1 text-[10px] px-1 py-0 bg-orange-600">
                                  {r.findings_summary.high} high
                                </Badge>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-lg font-bold tabular-nums">
                      {r.score}
                    </div>
                  </div>
                </Link>
              );
            })}

            <div className="flex items-center gap-2 pt-2 border-t text-sm">
              {overallCompliant ? (
                <>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-green-600 font-medium">
                    Compliant across all frameworks
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <span className="text-amber-600 font-medium">
                    Some frameworks have compliance issues
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          {!results ? (
            <>
              <Button variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleValidate}
                disabled={validateAll.isPending}
              >
                {validateAll.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Validate All Frameworks
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" asChild>
                <Link href={ROUTES.COMPLIANCE}>View All Compliance</Link>
              </Button>
              <Button onClick={() => handleClose(false)}>Done</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
