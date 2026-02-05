"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PolicyVersionParamSchema = exports.PolicyIdParamSchema = exports.ListPoliciesQuerySchema = exports.PublishPolicyRequestSchema = exports.UpdatePolicyVersionRequestSchema = exports.CreatePolicyRequestSchema = void 0;
const zod_1 = require("zod");
exports.CreatePolicyRequestSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(255),
    type: zod_1.z.enum(["access", "approval", "constraint", "delegation"]),
    definition_yaml: zod_1.z.string().min(1),
    change_notes: zod_1.z.string().optional(),
    created_by: zod_1.z.string().uuid()
});
exports.UpdatePolicyVersionRequestSchema = zod_1.z.object({
    definition_yaml: zod_1.z.string().min(1),
    change_notes: zod_1.z.string().optional(),
    expected_hash: zod_1.z.string().min(1),
    updated_by: zod_1.z.string().uuid()
});
exports.PublishPolicyRequestSchema = zod_1.z.object({
    approved_by: zod_1.z.string().uuid()
});
exports.ListPoliciesQuerySchema = zod_1.z.object({
    cursor: zod_1.z.string().optional(),
    size: zod_1.z.coerce.number().int().min(1).max(100).optional(),
    status: zod_1.z.enum(["draft", "active"]).optional(),
    type: zod_1.z.enum(["access", "approval", "constraint", "delegation"]).optional()
});
exports.PolicyIdParamSchema = zod_1.z.object({
    policyId: zod_1.z.string().min(1)
});
exports.PolicyVersionParamSchema = zod_1.z.object({
    policyId: zod_1.z.string().min(1),
    version: zod_1.z.coerce.number().int().min(1)
});
