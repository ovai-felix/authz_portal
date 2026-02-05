import { z } from "zod";

export const ValidateRequestSchema = z.object({
  policy_id: z.string().min(1),
  framework_code: z.string().min(1),
  definition_yaml: z.string().min(1),
  validated_by: z.string().uuid().optional(),
});

export type ValidateRequest = z.infer<typeof ValidateRequestSchema>;

export const ValidateAllRequestSchema = z.object({
  policy_id: z.string().min(1),
  definition_yaml: z.string().min(1),
  validated_by: z.string().uuid().optional(),
});

export type ValidateAllRequest = z.infer<typeof ValidateAllRequestSchema>;

export const ListValidationsQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
  policy_id: z.string().optional(),
  framework_code: z.string().optional(),
});

export type ListValidationsQuery = z.infer<typeof ListValidationsQuerySchema>;

export const ValidationIdParamSchema = z.object({
  validationId: z.string().min(1),
});

export const AutoFixRequestSchema = z.object({
  policy_id: z.string().min(1),
  definition_yaml: z.string().min(1),
  fix_type: z.string().min(1),
  control_id: z.string().min(1),
  applied_by: z.string().uuid().optional(),
});

export type AutoFixRequest = z.infer<typeof AutoFixRequestSchema>;

export const AutoFixAllRequestSchema = z.object({
  policy_id: z.string().min(1),
  definition_yaml: z.string().min(1),
  framework_code: z.string().optional(),
  applied_by: z.string().uuid().optional(),
});

export type AutoFixAllRequest = z.infer<typeof AutoFixAllRequestSchema>;

export const ScoreQuerySchema = z.object({
  policy_id: z.string().optional(),
  framework_code: z.string().optional(),
});

export const ScoreHistoryQuerySchema = z.object({
  policy_id: z.string().optional(),
  framework_code: z.string().optional(),
  days: z.coerce.number().int().min(1).max(365).default(30),
});

export const GenerateDocumentRequestSchema = z.object({
  title: z.string().min(1).max(255),
  document_type: z.string().min(1),
  framework_code: z.string().optional(),
  generated_by: z.string().uuid().optional(),
});

export type GenerateDocumentRequest = z.infer<typeof GenerateDocumentRequestSchema>;

export const ListDocumentsQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
});

export const RetentionPolicyRequestSchema = z.object({
  entity_type: z.string().min(1),
  retention_days: z.coerce.number().int().min(1).default(2555),
  archive_after_days: z.coerce.number().int().min(1).optional(),
  delete_after_archive: z.boolean().default(false),
  metadata: z.record(z.unknown()).optional(),
  created_by: z.string().uuid().optional(),
});

export type RetentionPolicyRequest = z.infer<typeof RetentionPolicyRequestSchema>;

export const DataClassificationRequestSchema = z.object({
  entity_type: z.string().min(1),
  entity_id: z.string().uuid(),
  classification: z.enum(["public", "internal", "confidential", "pii", "phi", "pci"]),
  tagged_by: z.string().uuid().optional(),
});

export type DataClassificationRequest = z.infer<typeof DataClassificationRequestSchema>;

export const DataClassificationDeleteSchema = z.object({
  entity_type: z.string().min(1),
  entity_id: z.string().uuid(),
});
