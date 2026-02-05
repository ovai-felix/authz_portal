"use client";

import { useRemoveAssignment } from "@/lib/hooks/use-assignments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface RemoveAssignmentDialogProps {
  userId: string;
  roleId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RemoveAssignmentDialog({
  userId,
  roleId,
  open,
  onOpenChange,
}: RemoveAssignmentDialogProps) {
  const removeAssignment = useRemoveAssignment();

  const handleRemove = () => {
    removeAssignment.mutate(
      {
        user_id: userId,
        role_id: roleId,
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
          <DialogTitle>Remove Assignment</DialogTitle>
          <DialogDescription>
            Are you sure you want to remove this user&apos;s role assignment?
            This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {removeAssignment.isError && (
          <p className="text-sm text-destructive">
            {removeAssignment.error?.message ||
              "Failed to remove assignment."}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleRemove}
            disabled={removeAssignment.isPending}
          >
            {removeAssignment.isPending ? "Removing..." : "Remove"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
