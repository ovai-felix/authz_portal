"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ListABACPoliciesQuerySchema = exports.ABACPolicyIdParamSchema = exports.UpdateABACPolicyRequestSchema = exports.CreateABACPolicyRequestSchema = exports.ABACConditionSchema = void 0;
const zod_1 = require("zod");
exports.ABACConditionSchema = zod_1.z.object({
    attribute_source: zod_1.z.enum(["subject", "resource", "environment", "context"]),
    attribute_key: zod_1.z.string().min(1).max(255),
    operator: zod_1.z.enum([
        "eq", "neq", "in", "not_in",
        "gt", "gte", "lt", "lte",
        "contains", "starts_with", "regex", "exists"
    ]),
    value: zod_1.z.unknown()
});
exports.CreateABACPolicyRequestSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(255),
    description: zod_1.z.string().optional(),
    priority: zod_1.z.number().int().min(0).max(1000).default(0),
    effect: zod_1.z.enum(["allow", "deny"]),
    resource_pattern: zod_1.z.string().min(1).max(500),
    action_pattern: zod_1.z.string().min(1).max(500),
    enabled: zod_1.z.boolean().default(true),
    conditions: zod_1.z.array(exports.ABACConditionSchema).default([]),
    created_by: zod_1.z.string().uuid()
});
exports.UpdateABACPolicyRequestSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(255).optional(),
    description: zod_1.z.string().optional(),
    priority: zod_1.z.number().int().min(0).max(1000).optional(),
    effect: zod_1.z.enum(["allow", "deny"]).optional(),
    resource_pattern: zod_1.z.string().min(1).max(500).optional(),
    action_pattern: zod_1.z.string().min(1).max(500).optional(),
    enabled: zod_1.z.boolean().optional(),
    conditions: zod_1.z.array(exports.ABACConditionSchema).optional(),
    updated_by: zod_1.z.string().uuid()
});
exports.ABACPolicyIdParamSchema = zod_1.z.object({
    policyId: zod_1.z.string().min(1)
});
exports.ListABACPoliciesQuerySchema = zod_1.z.object({
    cursor: zod_1.z.string().optional(),
    size: zod_1.z.coerce.number().int().min(1).max(100).optional(),
    enabled: zod_1.z.coerce.boolean().optional()
});
