"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowLeft } from "lucide-react";

import { usePolicy, useUpdatePolicyDraft } from "@/lib/hooks/use-policies";
import { ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

export default function EditPolicyPage() {
  const params = useParams();
  const router = useRouter();
  const policyId = params.policyId as string;
  const { data: session } = useSession();
  const { data: policy, isLoading } = usePolicy(policyId);
  const updateDraft = useUpdatePolicyDraft();

  const [definitionYaml, setDefinitionYaml] = useState<string | null>(null);
  const [changeNotes, setChangeNotes] = useState("");
  const [hashConflict, setHashConflict] = useState(false);

  // Initialize the YAML field once the policy loads
  const yamlValue =
    definitionYaml !== null
      ? definitionYaml
      : policy?.current_version_detail?.definition_yaml ?? "";

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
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

  if (policy.status !== "draft") {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">
          Only draft policies can be edited.
        </p>
        <Button variant="outline" asChild>
          <Link href={ROUTES.POLICY_DETAIL(policy.id)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Policy
          </Link>
        </Button>
      </div>
    );
  }

  const expectedHash =
    policy.current_version_detail?.hash ?? policy.hash;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id) return;

    setHashConflict(false);

    updateDraft.mutate(
      {
        policyId: policy.id,
        version: policy.current_version,
        input: {
          definition_yaml: yamlValue,
          change_notes: changeNotes || undefined,
          expected_hash: expectedHash,
          updated_by: session.user.id,
        },
      },
      {
        onSuccess: () => {
          router.push(ROUTES.POLICY_DETAIL(policy.id));
        },
        onError: (error) => {
          if (
            error.message.toLowerCase().includes("hash") ||
            error.message.toLowerCase().includes("conflict")
          ) {
            setHashConflict(true);
          }
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={ROUTES.POLICY_DETAIL(policy.id)}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Edit: {policy.name}
          </h1>
          <p className="text-muted-foreground">
            Update the draft policy definition
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        <div className="space-y-2">
          <Label htmlFor="definition_yaml">Policy Definition (YAML)</Label>
          <Textarea
            id="definition_yaml"
            value={yamlValue}
            onChange={(e) => setDefinitionYaml(e.target.value)}
            className="min-h-[300px] font-mono text-sm"
            placeholder="Enter policy definition in YAML format"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="change_notes">Change Notes (optional)</Label>
          <Textarea
            id="change_notes"
            value={changeNotes}
            onChange={(e) => setChangeNotes(e.target.value)}
            placeholder="Describe the changes in this update"
          />
        </div>

        {hashConflict && (
          <div className="rounded-md border border-amber-500/50 bg-amber-500/10 p-4">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              Conflict detected: This policy has been modified by another user
              since you started editing. Please reload the page and try again.
            </p>
          </div>
        )}

        {updateDraft.isError && !hashConflict && (
          <p className="text-sm text-destructive">
            {updateDraft.error?.message || "Failed to update draft."}
          </p>
        )}

        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(ROUTES.POLICY_DETAIL(policy.id))}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={updateDraft.isPending}>
            {updateDraft.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
