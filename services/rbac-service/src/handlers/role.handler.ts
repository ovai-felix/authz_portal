import { FastifyRequest, FastifyReply } from "fastify";
import { RoleRepository } from "../repositories/role.repository";
import { AuditEmitter } from "../services/audit-emitter";
import {
  CreateRoleRequestSchema,
  UpdateRoleRequestSchema,
  ReplacePermissionsRequestSchema,
  RoleIdParamSchema,
  ListRolesQuerySchema
} from "../schemas/role.schemas";
import { notFound, toPublicId, stripPrefix, parsePaginationParams } from "@idme/common-middleware";

function serializeRole(role: {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  metadata: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}) {
  return {
    id: toPublicId("rol", role.id),
    tenant_id: role.tenant_id,
    name: role.name,
    description: role.description,
    metadata: role.metadata,
    created_at: role.created_at,
    updated_at: role.updated_at
  };
}

export function createRoleHandlers(repo: RoleRepository, auditEmitter: AuditEmitter) {
  return {
    async listRoles(request: FastifyRequest, reply: FastifyReply) {
      const query = ListRolesQuerySchema.parse(request.query);
      const pagination = parsePaginationParams(query);
      const tenantId = request.tenantId;

      const result = await repo.list(tenantId, pagination.cursor, pagination.size);

      return reply.send({
        data: result.data.map(serializeRole),
        pagination: {
          ...(result.next_cursor !== undefined && { next_cursor: result.next_cursor }),
          has_more: result.has_more,
          size: result.data.length
        }
      });
    },

    async createRole(request: FastifyRequest, reply: FastifyReply) {
      const body = CreateRoleRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const role = await repo.create(tenantId, body);

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "role",
        entity_id: role.id,
        event_type: "role.created",
        payload: { name: body.name }
      });

      return reply.status(201).send(serializeRole(role));
    },

    async getRole(request: FastifyRequest, reply: FastifyReply) {
      const { roleId: rawId } = RoleIdParamSchema.parse(request.params);
      const roleId = rawId.startsWith("rol_") ? stripPrefix(rawId) : rawId;
      const tenantId = request.tenantId;

      const role = await repo.findById(tenantId, roleId);
      if (!role) {
        throw notFound(`Role '${rawId}' not found`);
      }

      return reply.send(serializeRole(role));
    },

    async updateRole(request: FastifyRequest, reply: FastifyReply) {
      const { roleId: rawId } = RoleIdParamSchema.parse(request.params);
      const roleId = rawId.startsWith("rol_") ? stripPrefix(rawId) : rawId;
      const body = UpdateRoleRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const role = await repo.update(tenantId, roleId, body);
      if (!role) {
        throw notFound(`Role '${rawId}' not found`);
      }

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "role",
        entity_id: roleId,
        event_type: "role.updated",
        payload: { ...body }
      });

      return reply.send(serializeRole(role));
    },

    async replacePermissions(request: FastifyRequest, reply: FastifyReply) {
      const { roleId: rawId } = RoleIdParamSchema.parse(request.params);
      const roleId = rawId.startsWith("rol_") ? stripPrefix(rawId) : rawId;
      const body = ReplacePermissionsRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      // Check role exists
      const role = await repo.findById(tenantId, roleId);
      if (!role) {
        throw notFound(`Role '${rawId}' not found`);
      }

      const permissions = await repo.replacePermissions(tenantId, roleId, body.permissions);

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "role",
        entity_id: roleId,
        event_type: "role.permissions_replaced",
        payload: { permission_count: permissions.length }
      });

      return reply.send({
        role_id: toPublicId("rol", roleId),
        permissions: permissions.map((p) => ({
          permission_id: toPublicId("perm", p.permission_id),
          scope: p.scope,
          created_at: p.created_at
        }))
      });
    }
  };
}
