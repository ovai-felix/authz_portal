import { z } from "zod";

export const DiffQuerySchema = z.object({
  from: z.coerce.number().int().min(1),
  to: z.coerce.number().int().min(1)
});

export type DiffQuery = z.infer<typeof DiffQuerySchema>;

export const RollbackRequestSchema = z.object({
  target_version: z.number().int().min(1),
  change_notes: z.string().optional(),
  created_by: z.string().uuid()
});

export type RollbackRequest = z.infer<typeof RollbackRequestSchema>;

export const VersionParamSchema = z.object({
  policyId: z.string().min(1),
  version: z.coerce.number().int().min(1)
});

export const VersionListQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional()
});
