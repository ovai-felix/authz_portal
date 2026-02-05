import { FastifyRequest, FastifyReply } from "fastify";
import { AssignmentRepository } from "../repositories/assignment.repository";
import { AuditEmitter } from "../services/audit-emitter";
import {
  AssignRoleRequestSchema,
  RemoveAssignmentRequestSchema,
  ListAssignmentsQuerySchema,
  RoleIdParamSchema
} from "../schemas/role.schemas";
import { notFound, toPublicId, stripPrefix, parsePaginationParams } from "@idme/common-middleware";

function serializeAssignment(assignment: {
  id: string;
  user_id: string;
  role_id: string;
  assignment_type: string;
  expires_at: Date | null;
  granted_by: string;
  created_at: Date;
}) {
  return {
    id: toPublicId("asn", assignment.id),
    user_id: assignment.user_id,
    role_id: toPublicId("rol", assignment.role_id),
    assignment_type: assignment.assignment_type,
    expires_at: assignment.expires_at,
    granted_by: assignment.granted_by,
    created_at: assignment.created_at
  };
}

export function createAssignmentHandlers(repo: AssignmentRepository, auditEmitter: AuditEmitter) {
  return {
    async listAssignments(request: FastifyRequest, reply: FastifyReply) {
      const { roleId: rawId } = RoleIdParamSchema.parse(request.params);
      const roleId = rawId.startsWith("rol_") ? stripPrefix(rawId) : rawId;
      const query = ListAssignmentsQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const { cursor, size } = parsePaginationParams({ cursor: query.cursor, size: query.size });

      const result = await repo.listByRole(tenantId, roleId, cursor, size);

      return reply.send({
        data: result.data.map(serializeAssignment),
        pagination: {
          next_cursor: result.next_cursor,
          has_more: result.has_more,
          size: result.data.length
        }
      });
    },

    async assignRole(request: FastifyRequest, reply: FastifyReply) {
      const body = AssignRoleRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const assignment = await repo.create(tenantId, body);

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "assignment",
        entity_id: assignment.id,
        event_type: "role.assigned",
        payload: {
          user_id: body.user_id,
          role_id: body.role_id,
          assignment_type: body.assignment_type
        }
      });

      return reply.status(201).send(serializeAssignment(assignment));
    },

    async removeAssignment(request: FastifyRequest, reply: FastifyReply) {
      const body = RemoveAssignmentRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const removed = await repo.remove(tenantId, body.user_id, body.role_id);
      if (!removed) {
        throw notFound("Assignment not found");
      }

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "assignment",
        entity_id: `${body.user_id}:${body.role_id}`,
        event_type: "role.unassigned",
        payload: {
          user_id: body.user_id,
          role_id: body.role_id
        }
      });

      return reply.status(204).send();
    }
  };
}
