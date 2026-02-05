"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil, Rocket, ClipboardCheck } from "lucide-react";

import { usePolicy } from "@/lib/hooks/use-policies";
import { ROUTES } from "@/lib/constants";
import { PolicyDetailCard } from "@/components/policies/policy-detail-card";
import { PolicyVersionInfo } from "@/components/policies/policy-version-info";
import { PublishPolicyDialog } from "@/components/policies/publish-policy-dialog";
import { ValidateComplianceDialog } from "@/components/policies/validate-compliance-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function PolicyDetailPage() {
  const params = useParams();
  const policyId = params.policyId as string;
  const { data: policy, isLoading } = usePolicy(policyId);
  const [publishOpen, setPublishOpen] = useState(false);
  const [validateOpen, setValidateOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!policy) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">Policy not found.</p>
        <Button variant="outline" asChild>
          <Link href={ROUTES.POLICIES}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Policies
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={ROUTES.POLICIES}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">{policy.name}</h1>
        </div>
        <div className="flex gap-2">
          {policy.current_version_detail && (
            <Button
              variant="outline"
              onClick={() => setValidateOpen(true)}
            >
              <ClipboardCheck className="mr-2 h-4 w-4" />
              Validate Compliance
            </Button>
          )}
          {policy.status === "draft" && (
            <>
              <Button variant="outline" asChild>
                <Link href={ROUTES.POLICY_EDIT(policy.id)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit Draft
                </Link>
              </Button>
              <Button onClick={() => setPublishOpen(true)}>
                <Rocket className="mr-2 h-4 w-4" />
                Publish
              </Button>
            </>
          )}
        </div>
      </div>

      <PolicyDetailCard policy={policy} />

      {policy.current_version_detail && (
        <PolicyVersionInfo version={policy.current_version_detail} />
      )}

      <PublishPolicyDialog
        policyId={policy.id}
        open={publishOpen}
        onOpenChange={setPublishOpen}
      />

      {policy.current_version_detail && (
        <ValidateComplianceDialog
          policyId={policy.id}
          definitionYaml={policy.current_version_detail.definition_yaml}
          open={validateOpen}
          onOpenChange={setValidateOpen}
        />
      )}
    </div>
  );
}
