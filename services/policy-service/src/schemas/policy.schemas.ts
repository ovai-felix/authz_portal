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

export const POLICY_STATUSES = [
  "draft", "in_review", "approved", "active", "shadow", "deprecated", "revoked"
] as const;
export type PolicyStatus = typeof POLICY_STATUSES[number];

export const ListPoliciesQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
  status: z.enum(POLICY_STATUSES).optional(),
  type: z.enum(["access", "approval", "constraint", "delegation"]).optional(),
  domain: z.string().optional(),
  tags: z.string().optional(),
});

export type ListPoliciesQuery = z.infer<typeof ListPoliciesQuerySchema>;

export const PolicyIdParamSchema = z.object({
  policyId: z.string().min(1)
});

export const PolicyVersionParamSchema = z.object({
  policyId: z.string().min(1),
  version: z.coerce.number().int().min(1)
});

// ---------------------------------------------------------------------------
// Lifecycle transition schemas
// ---------------------------------------------------------------------------

export const LifecycleTransitionSchema = z.object({
  actor_id: z.string().uuid(),
  comment: z.string().optional(),
});

export type LifecycleTransition = z.infer<typeof LifecycleTransitionSchema>;

export const DeprecatePolicySchema = z.object({
  actor_id: z.string().uuid(),
  replacement_policy_id: z.string().optional(),
  comment: z.string().optional(),
});

export type DeprecatePolicy = z.infer<typeof DeprecatePolicySchema>;
