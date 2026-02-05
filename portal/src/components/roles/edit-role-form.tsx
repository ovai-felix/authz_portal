"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import type { Role } from "@/types/api";
import { useUpdateRole } from "@/lib/hooks/use-roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const editRoleSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().optional(),
});

type EditRoleFormValues = z.infer<typeof editRoleSchema>;

interface EditRoleFormProps {
  role: Role;
}

export function EditRoleForm({ role }: EditRoleFormProps) {
  const updateRole = useUpdateRole();
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<EditRoleFormValues>({
    resolver: zodResolver(editRoleSchema),
    defaultValues: {
      name: role.name,
      description: role.description || "",
    },
  });

  const onSubmit = (values: EditRoleFormValues) => {
    setSuccess(false);
    updateRole.mutate(
      {
        roleId: role.id,
        input: {
          name: values.name,
          description: values.description || undefined,
        },
      },
      {
        onSuccess: () => {
          setSuccess(true);
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="edit-name">Name</Label>
        <Input
          id="edit-name"
          placeholder="Enter role name"
          {...register("name")}
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-description">Description (optional)</Label>
        <Textarea
          id="edit-description"
          placeholder="Describe the purpose of this role"
          {...register("description")}
        />
        {errors.description && (
          <p className="text-sm text-destructive">
            {errors.description.message}
          </p>
        )}
      </div>

      {updateRole.isError && (
        <p className="text-sm text-destructive">
          {updateRole.error?.message || "Failed to update role."}
        </p>
      )}

      {success && (
        <p className="text-sm text-green-600">Role updated successfully.</p>
      )}

      <Button type="submit" disabled={updateRole.isPending || !isDirty}>
        {updateRole.isPending ? "Saving..." : "Save Changes"}
      </Button>
    </form>
  );
}
