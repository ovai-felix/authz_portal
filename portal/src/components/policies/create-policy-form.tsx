"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useCreatePolicy } from "@/lib/hooks/use-policies";
import { POLICY_TYPES, ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const createPolicySchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  type: z.enum(["access", "approval", "constraint", "delegation"], {
    required_error: "Policy type is required",
  }),
  definition_yaml: z.string().min(1, "Policy definition is required"),
  change_notes: z.string().optional(),
});

type CreatePolicyFormValues = z.infer<typeof createPolicySchema>;

export function CreatePolicyForm() {
  const router = useRouter();
  const { data: session } = useSession();
  const createPolicy = useCreatePolicy();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreatePolicyFormValues>({
    resolver: zodResolver(createPolicySchema),
    defaultValues: {
      name: "",
      definition_yaml: "",
      change_notes: "",
    },
  });

  const selectedType = watch("type");

  const onSubmit = (values: CreatePolicyFormValues) => {
    if (!session?.user?.id) return;

    createPolicy.mutate(
      {
        name: values.name,
        type: values.type,
        definition_yaml: values.definition_yaml,
        change_notes: values.change_notes || undefined,
        created_by: session.user.id,
      },
      {
        onSuccess: (policy) => {
          router.push(ROUTES.POLICY_DETAIL(policy.id));
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          placeholder="Enter policy name"
          {...register("name")}
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="type">Type</Label>
        <Select
          value={selectedType}
          onValueChange={(value) =>
            setValue("type", value as CreatePolicyFormValues["type"], {
              shouldValidate: true,
            })
          }
        >
          <SelectTrigger id="type">
            <SelectValue placeholder="Select a policy type" />
          </SelectTrigger>
          <SelectContent>
            {POLICY_TYPES.map((policyType) => (
              <SelectItem key={policyType.value} value={policyType.value}>
                {policyType.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.type && (
          <p className="text-sm text-destructive">{errors.type.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="definition_yaml">Policy Definition (YAML)</Label>
        <Textarea
          id="definition_yaml"
          placeholder="Enter policy definition in YAML format"
          className="min-h-[200px] font-mono text-sm"
          {...register("definition_yaml")}
        />
        {errors.definition_yaml && (
          <p className="text-sm text-destructive">
            {errors.definition_yaml.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="change_notes">Change Notes (optional)</Label>
        <Textarea
          id="change_notes"
          placeholder="Describe the changes in this version"
          {...register("change_notes")}
        />
        {errors.change_notes && (
          <p className="text-sm text-destructive">
            {errors.change_notes.message}
          </p>
        )}
      </div>

      {createPolicy.isError && (
        <p className="text-sm text-destructive">
          {createPolicy.error?.message || "Failed to create policy."}
        </p>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(ROUTES.POLICIES)}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={createPolicy.isPending}>
          {createPolicy.isPending ? "Creating..." : "Create Policy"}
        </Button>
      </div>
    </form>
  );
}
