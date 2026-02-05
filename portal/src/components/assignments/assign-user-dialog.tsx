"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSession } from "next-auth/react";

import { useAssignRole } from "@/lib/hooks/use-assignments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const assignUserSchema = z
  .object({
    user_id: z
      .string()
      .min(1, "User ID is required")
      .uuid("Must be a valid UUID"),
    assignment_type: z.enum(["permanent", "temporary"]),
    expires_at: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.assignment_type === "temporary" && !data.expires_at) {
        return false;
      }
      return true;
    },
    {
      message: "Expiration date is required for temporary assignments",
      path: ["expires_at"],
    }
  );

type AssignUserFormValues = z.infer<typeof assignUserSchema>;

interface AssignUserDialogProps {
  roleId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AssignUserDialog({
  roleId,
  open,
  onOpenChange,
}: AssignUserDialogProps) {
  const { data: session } = useSession();
  const assignRole = useAssignRole();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<AssignUserFormValues>({
    resolver: zodResolver(assignUserSchema),
    defaultValues: {
      user_id: "",
      assignment_type: "permanent",
      expires_at: "",
    },
  });

  const assignmentType = watch("assignment_type");

  const onSubmit = (values: AssignUserFormValues) => {
    if (!session?.user?.id) return;

    assignRole.mutate(
      {
        user_id: values.user_id,
        role_id: roleId,
        assignment_type: values.assignment_type,
        expires_at:
          values.assignment_type === "temporary" && values.expires_at
            ? new Date(values.expires_at).toISOString()
            : undefined,
        granted_by: session.user.id,
      },
      {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign User</DialogTitle>
          <DialogDescription>
            Assign a user to this role. You can choose a permanent or temporary
            assignment.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="user_id">User ID</Label>
            <Input
              id="user_id"
              placeholder="Enter user UUID"
              {...register("user_id")}
            />
            {errors.user_id && (
              <p className="text-sm text-destructive">
                {errors.user_id.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="assignment_type">Assignment Type</Label>
            <Select
              value={assignmentType}
              onValueChange={(value) =>
                setValue(
                  "assignment_type",
                  value as "permanent" | "temporary",
                  { shouldValidate: true }
                )
              }
            >
              <SelectTrigger id="assignment_type">
                <SelectValue placeholder="Select assignment type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="permanent">Permanent</SelectItem>
                <SelectItem value="temporary">Temporary</SelectItem>
              </SelectContent>
            </Select>
            {errors.assignment_type && (
              <p className="text-sm text-destructive">
                {errors.assignment_type.message}
              </p>
            )}
          </div>

          {assignmentType === "temporary" && (
            <div className="space-y-2">
              <Label htmlFor="expires_at">Expires At</Label>
              <Input
                id="expires_at"
                type="datetime-local"
                {...register("expires_at")}
              />
              {errors.expires_at && (
                <p className="text-sm text-destructive">
                  {errors.expires_at.message}
                </p>
              )}
            </div>
          )}

          {assignRole.isError && (
            <p className="text-sm text-destructive">
              {assignRole.error?.message || "Failed to assign user."}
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
            <Button type="submit" disabled={assignRole.isPending}>
              {assignRole.isPending ? "Assigning..." : "Assign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
