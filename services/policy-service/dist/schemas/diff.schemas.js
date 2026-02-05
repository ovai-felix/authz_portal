"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VersionListQuerySchema = exports.VersionParamSchema = exports.RollbackRequestSchema = exports.DiffQuerySchema = void 0;
const zod_1 = require("zod");
exports.DiffQuerySchema = zod_1.z.object({
    from: zod_1.z.coerce.number().int().min(1),
    to: zod_1.z.coerce.number().int().min(1)
});
exports.RollbackRequestSchema = zod_1.z.object({
    target_version: zod_1.z.number().int().min(1),
    change_notes: zod_1.z.string().optional(),
    created_by: zod_1.z.string().uuid()
});
exports.VersionParamSchema = zod_1.z.object({
    policyId: zod_1.z.string().min(1),
    version: zod_1.z.coerce.number().int().min(1)
});
exports.VersionListQuerySchema = zod_1.z.object({
    cursor: zod_1.z.string().optional(),
    size: zod_1.z.coerce.number().int().min(1).max(100).optional()
});
