"use client";

import { Button } from "@/components/ui/button";
import type { PolicyStatus } from "@/types/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface PolicyLifecycleActionsProps {
  policyId: string;
  status: PolicyStatus;
  actorId: string;
}

const TRANSITIONS: Record<PolicyStatus, { label: string; target: string; variant?: "default" | "destructive" | "outline" | "secondary" }[]> = {
  draft: [{ label: "Submit for Review", target: "review" }],
  in_review: [
    { label: "Approve", target: "approve" },
    { label: "Return to Draft", target: "review", variant: "outline" },
  ],
  approved: [{ label: "Activate", target: "publish" }],
  active: [
    { label: "Shadow Mode", target: "shadow", variant: "secondary" },
    { label: "Deprecate", target: "deprecate", variant: "outline" },
    { label: "Revoke", target: "revoke", variant: "destructive" },
  ],
  shadow: [
    { label: "Activate", target: "publish" },
    { label: "Deprecate", target: "deprecate", variant: "outline" },
    { label: "Revoke", target: "revoke", variant: "destructive" },
  ],
  deprecated: [{ label: "Revoke", target: "revoke", variant: "destructive" }],
  revoked: [],
};

async function transitionPolicy(policyId: string, action: string, actorId: string) {
  const res = await fetch(`/api/authz/v2/policies/${policyId}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actor_id: actorId, approved_by: actorId }),
  });
  if (!res.ok) throw new Error(`Failed to ${action} policy`);
  return res.json();
}

export function PolicyLifecycleActions({ policyId, status, actorId }: PolicyLifecycleActionsProps) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ action }: { action: string }) =>
      transitionPolicy(policyId, action, actorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policies"] });
      queryClient.invalidateQueries({ queryKey: ["policy", policyId] });
    },
  });

  const actions = TRANSITIONS[status] ?? [];

  if (actions.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      {actions.map((action) => (
        <Button
          key={action.target}
          variant={action.variant ?? "default"}
          size="sm"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate({ action: action.target })}
        >
          {action.label}
        </Button>
      ))}
    </div>
  );
}
