import { z } from "zod";

export const CreatePolicyRequestSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.enum(["access", "approval", "constraint", "delegation"]),
  definition_yaml: z.string().min(1),
  change_notes: z.string().optional(),
  created_by: z.string().uuid()
});

export type CreatePolicyRequest = z.infer<typeof CreatePolicyRequestSchema>;

export const UpdatePolicyVersionRequestSchema = z.object({
  definition_yaml: z.string().min(1),
  change_notes: z.string().optional(),
  expected_hash: z.string().min(1),
  updated_by: z.string().uuid()
});

export type UpdatePolicyVersionRequest = z.infer<typeof UpdatePolicyVersionRequestSchema>;

export const PublishPolicyRequestSchema = z.object({
  approved_by: z.string().uuid()
});

export type PublishPolicyRequest = z.infer<typeof PublishPolicyRequestSchema>;

export const ListPoliciesQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
  status: z.enum(["draft", "active"]).optional(),
  type: z.enum(["access", "approval", "constraint", "delegation"]).optional()
});

export type ListPoliciesQuery = z.infer<typeof ListPoliciesQuerySchema>;

export const PolicyIdParamSchema = z.object({
  policyId: z.string().min(1)
});

export const PolicyVersionParamSchema = z.object({
  policyId: z.string().min(1),
  version: z.coerce.number().int().min(1)
});
