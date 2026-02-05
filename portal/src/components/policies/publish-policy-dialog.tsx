"use client";

import { useSession } from "next-auth/react";
import { usePublishPolicy } from "@/lib/hooks/use-policies";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PublishPolicyDialogProps {
  policyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PublishPolicyDialog({
  policyId,
  open,
  onOpenChange,
}: PublishPolicyDialogProps) {
  const { data: session } = useSession();
  const publishPolicy = usePublishPolicy();

  const handlePublish = () => {
    if (!session?.user?.id) return;

    publishPolicy.mutate(
      {
        policyId,
        input: { approved_by: session.user.id },
      },
      {
        onSuccess: () => {
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Publish Policy</DialogTitle>
          <DialogDescription>
            This will publish the current draft and make it the active version.
            This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {publishPolicy.isError && (
          <p className="text-sm text-destructive">
            {publishPolicy.error?.message || "Failed to publish policy."}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={publishPolicy.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handlePublish}
            disabled={publishPolicy.isPending}
          >
            {publishPolicy.isPending ? "Publishing..." : "Publish"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
