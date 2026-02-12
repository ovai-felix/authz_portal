import { z } from "zod";

export const CreateTemplateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().min(1),
  category: z.string().min(1),
  industry: z.string().optional(),
  compliance_frameworks: z.array(z.string()).optional(),
  definition_yaml: z.string().min(1),
  scenarios: z.array(z.record(z.unknown())).optional(),
  is_official: z.boolean().default(false),
});

export type CreateTemplate = z.infer<typeof CreateTemplateSchema>;

export const ListTemplatesQuerySchema = z.object({
  category: z.string().optional(),
  industry: z.string().optional(),
  search: z.string().optional(),
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
});

export const TemplateIdParamSchema = z.object({
  templateId: z.string().uuid(),
});

export const UseTemplateSchema = z.object({
  created_by: z.string().uuid(),
});
