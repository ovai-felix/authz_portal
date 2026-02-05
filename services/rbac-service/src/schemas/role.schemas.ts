import { z } from "zod";

export const CreateRoleRequestSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  metadata: z.record(z.unknown()).optional()
});

export type CreateRoleRequest = z.infer<typeof CreateRoleRequestSchema>;

export const UpdateRoleRequestSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  metadata: z.record(z.unknown()).optional()
});

export type UpdateRoleRequest = z.infer<typeof UpdateRoleRequestSchema>;

export const ReplacePermissionsRequestSchema = z.object({
  permissions: z.array(
    z.object({
      permission_id: z.string().uuid(),
      scope: z.string().default("tenant")
    })
  )
});

export type ReplacePermissionsRequest = z.infer<typeof ReplacePermissionsRequestSchema>;

export const AssignRoleRequestSchema = z.object({
  user_id: z.string().uuid(),
  role_id: z.string().uuid(),
  assignment_type: z.enum(["permanent", "temporary"]).default("permanent"),
  expires_at: z.string().datetime().optional(),
  granted_by: z.string().uuid()
});

export type AssignRoleRequest = z.infer<typeof AssignRoleRequestSchema>;

export const RemoveAssignmentRequestSchema = z.object({
  user_id: z.string().uuid(),
  role_id: z.string().uuid()
});

export type RemoveAssignmentRequest = z.infer<typeof RemoveAssignmentRequestSchema>;

export const RoleIdParamSchema = z.object({
  roleId: z.string().min(1)
});

export const AssignmentIdParamSchema = z.object({
  assignmentId: z.string().min(1)
});

export const ListRolesQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional()
});

export const ListAssignmentsQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional()
});
