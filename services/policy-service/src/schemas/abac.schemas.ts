import { z } from "zod";

export const ABACConditionSchema = z.object({
  attribute_source: z.enum(["subject", "resource", "environment", "context"]),
  attribute_key: z.string().min(1).max(255),
  operator: z.enum([
    "eq", "neq", "in", "not_in",
    "gt", "gte", "lt", "lte",
    "contains", "starts_with", "regex", "exists"
  ]),
  value: z.unknown()
});

export const CreateABACPolicyRequestSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  priority: z.number().int().min(0).max(1000).default(0),
  effect: z.enum(["allow", "deny"]),
  resource_pattern: z.string().min(1).max(500),
  action_pattern: z.string().min(1).max(500),
  enabled: z.boolean().default(true),
  conditions: z.array(ABACConditionSchema).default([]),
  created_by: z.string().uuid()
});

export type CreateABACPolicyRequest = z.infer<typeof CreateABACPolicyRequestSchema>;

export const UpdateABACPolicyRequestSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  priority: z.number().int().min(0).max(1000).optional(),
  effect: z.enum(["allow", "deny"]).optional(),
  resource_pattern: z.string().min(1).max(500).optional(),
  action_pattern: z.string().min(1).max(500).optional(),
  enabled: z.boolean().optional(),
  conditions: z.array(ABACConditionSchema).optional(),
  updated_by: z.string().uuid()
});

export type UpdateABACPolicyRequest = z.infer<typeof UpdateABACPolicyRequestSchema>;

export const ABACPolicyIdParamSchema = z.object({
  policyId: z.string().min(1)
});

export const ListABACPoliciesQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
  enabled: z.coerce.boolean().optional()
});

export type ListABACPoliciesQuery = z.infer<typeof ListABACPoliciesQuerySchema>;
