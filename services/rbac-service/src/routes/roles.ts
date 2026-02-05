import { FastifyInstance } from "fastify";
import { RoleRepository } from "../repositories/role.repository";
import { AssignmentRepository } from "../repositories/assignment.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { createRoleHandlers } from "../handlers/role.handler";
import { createAssignmentHandlers } from "../handlers/assignment.handler";

export async function registerRoleRoutes(
  app: FastifyInstance,
  opts: {
    roleRepo: RoleRepository;
    assignmentRepo: AssignmentRepository;
    auditEmitter: AuditEmitter;
  }
): Promise<void> {
  const roleHandlers = createRoleHandlers(opts.roleRepo, opts.auditEmitter);
  const assignmentHandlers = createAssignmentHandlers(opts.assignmentRepo, opts.auditEmitter);

  // Role CRUD
  app.get("/authz/v2/roles", roleHandlers.listRoles);
  app.post("/authz/v2/roles", roleHandlers.createRole);
  app.get("/authz/v2/roles/:roleId", roleHandlers.getRole);
  app.put("/authz/v2/roles/:roleId", roleHandlers.updateRole);
  app.put("/authz/v2/roles/:roleId/permissions", roleHandlers.replacePermissions);

  // Assignments
  app.get("/authz/v2/roles/:roleId/assignments", assignmentHandlers.listAssignments);
  app.post("/authz/v2/roles/assignments", assignmentHandlers.assignRole);
  app.delete("/authz/v2/roles/assignments", assignmentHandlers.removeAssignment);
}
