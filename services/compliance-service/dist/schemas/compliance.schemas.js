"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataClassificationDeleteSchema = exports.DataClassificationRequestSchema = exports.RetentionPolicyRequestSchema = exports.ListDocumentsQuerySchema = exports.GenerateDocumentRequestSchema = exports.ScoreHistoryQuerySchema = exports.ScoreQuerySchema = exports.AutoFixAllRequestSchema = exports.AutoFixRequestSchema = exports.ValidationIdParamSchema = exports.ListValidationsQuerySchema = exports.ValidateAllRequestSchema = exports.ValidateRequestSchema = void 0;
const zod_1 = require("zod");
exports.ValidateRequestSchema = zod_1.z.object({
    policy_id: zod_1.z.string().min(1),
    framework_code: zod_1.z.string().min(1),
    definition_yaml: zod_1.z.string().min(1),
    validated_by: zod_1.z.string().uuid().optional(),
});
exports.ValidateAllRequestSchema = zod_1.z.object({
    policy_id: zod_1.z.string().min(1),
    definition_yaml: zod_1.z.string().min(1),
    validated_by: zod_1.z.string().uuid().optional(),
});
exports.ListValidationsQuerySchema = zod_1.z.object({
    cursor: zod_1.z.string().optional(),
    size: zod_1.z.coerce.number().int().min(1).max(100).optional(),
    policy_id: zod_1.z.string().optional(),
    framework_code: zod_1.z.string().optional(),
});
exports.ValidationIdParamSchema = zod_1.z.object({
    validationId: zod_1.z.string().min(1),
});
exports.AutoFixRequestSchema = zod_1.z.object({
    policy_id: zod_1.z.string().min(1),
    definition_yaml: zod_1.z.string().min(1),
    fix_type: zod_1.z.string().min(1),
    control_id: zod_1.z.string().min(1),
    applied_by: zod_1.z.string().uuid().optional(),
});
exports.AutoFixAllRequestSchema = zod_1.z.object({
    policy_id: zod_1.z.string().min(1),
    definition_yaml: zod_1.z.string().min(1),
    framework_code: zod_1.z.string().optional(),
    applied_by: zod_1.z.string().uuid().optional(),
});
exports.ScoreQuerySchema = zod_1.z.object({
    policy_id: zod_1.z.string().optional(),
    framework_code: zod_1.z.string().optional(),
});
exports.ScoreHistoryQuerySchema = zod_1.z.object({
    policy_id: zod_1.z.string().optional(),
    framework_code: zod_1.z.string().optional(),
    days: zod_1.z.coerce.number().int().min(1).max(365).default(30),
});
exports.GenerateDocumentRequestSchema = zod_1.z.object({
    title: zod_1.z.string().min(1).max(255),
    document_type: zod_1.z.string().min(1),
    framework_code: zod_1.z.string().optional(),
    generated_by: zod_1.z.string().uuid().optional(),
});
exports.ListDocumentsQuerySchema = zod_1.z.object({
    cursor: zod_1.z.string().optional(),
    size: zod_1.z.coerce.number().int().min(1).max(100).optional(),
});
exports.RetentionPolicyRequestSchema = zod_1.z.object({
    entity_type: zod_1.z.string().min(1),
    retention_days: zod_1.z.coerce.number().int().min(1).default(2555),
    archive_after_days: zod_1.z.coerce.number().int().min(1).optional(),
    delete_after_archive: zod_1.z.boolean().default(false),
    metadata: zod_1.z.record(zod_1.z.unknown()).optional(),
    created_by: zod_1.z.string().uuid().optional(),
});
exports.DataClassificationRequestSchema = zod_1.z.object({
    entity_type: zod_1.z.string().min(1),
    entity_id: zod_1.z.string().uuid(),
    classification: zod_1.z.enum(["public", "internal", "confidential", "pii", "phi", "pci"]),
    tagged_by: zod_1.z.string().uuid().optional(),
});
exports.DataClassificationDeleteSchema = zod_1.z.object({
    entity_type: zod_1.z.string().min(1),
    entity_id: zod_1.z.string().uuid(),
});
