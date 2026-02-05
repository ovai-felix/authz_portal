import { FastifyRequest, FastifyReply } from "fastify";
import { ABACRepository } from "../repositories/abac.repository";
import { AuditEmitter } from "../services/audit-emitter";
import {
  CreateABACPolicyRequestSchema,
  UpdateABACPolicyRequestSchema,
  ABACPolicyIdParamSchema,
  ListABACPoliciesQuerySchema,
} from "../schemas/abac.schemas";
import { notFound, badRequest, toPublicId, stripPrefix, parsePaginationParams } from "@idme/common-middleware";

function serializeABACPolicy(policy: {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  priority: number;
  effect: string;
  resource_pattern: string;
  action_pattern: string;
  enabled: boolean;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  conditions?: Array<{
    id: string;
    policy_id: string;
    attribute_source: string;
    attribute_key: string;
    operator: string;
    value: unknown;
    created_at: Date;
  }>;
}) {
  return {
    id: toPublicId("abac", policy.id),
    tenant_id: policy.tenant_id,
    name: policy.name,
    description: policy.description,
    priority: policy.priority,
    effect: policy.effect,
    resource_pattern: policy.resource_pattern,
    action_pattern: policy.action_pattern,
    enabled: policy.enabled,
    created_by: policy.created_by,
    created_at: policy.created_at,
    updated_at: policy.updated_at,
    ...(policy.conditions && {
      conditions: policy.conditions.map((c) => ({
        id: c.id,
        attribute_source: c.attribute_source,
        attribute_key: c.attribute_key,
        operator: c.operator,
        value: c.value,
      })),
    }),
  };
}

export function createABACHandlers(repo: ABACRepository, auditEmitter: AuditEmitter) {
  return {
    async listABACPolicies(request: FastifyRequest, reply: FastifyReply) {
      const query = ListABACPoliciesQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const { cursor, size } = parsePaginationParams({ cursor: query.cursor, size: query.size });

      const result = await repo.list(tenantId, cursor, size);

      return reply.send({
        data: result.data.map((p) => serializeABACPolicy(p)),
        pagination: {
          next_cursor: result.next_cursor,
          has_more: result.has_more,
          size: result.data.length,
        },
      });
    },

    async createABACPolicy(request: FastifyRequest, reply: FastifyReply) {
      const body = CreateABACPolicyRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const policy = await repo.create(tenantId, body);

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "abac_policy",
        entity_id: policy.id,
        event_type: "abac_policy.created",
        payload: { name: body.name, effect: body.effect, conditions_count: body.conditions.length },
      });

      return reply.status(201).send(serializeABACPolicy(policy));
    },

    async getABACPolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = ABACPolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("abac_") ? stripPrefix(rawId) : rawId;
      const tenantId = request.tenantId;

      const policy = await repo.findById(tenantId, policyId);
      if (!policy) {
        throw notFound(`ABAC policy '${rawId}' not found`);
      }

      return reply.send(serializeABACPolicy(policy));
    },

    async updateABACPolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = ABACPolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("abac_") ? stripPrefix(rawId) : rawId;
      const body = UpdateABACPolicyRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const policy = await repo.update(tenantId, policyId, body);
      if (!policy) {
        throw notFound(`ABAC policy '${rawId}' not found`);
      }

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "abac_policy",
        entity_id: policyId,
        event_type: "abac_policy.updated",
        payload: { name: policy.name },
      });

      return reply.send(serializeABACPolicy(policy));
    },

    async deleteABACPolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = ABACPolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("abac_") ? stripPrefix(rawId) : rawId;
      const tenantId = request.tenantId;

      const deleted = await repo.delete(tenantId, policyId);
      if (!deleted) {
        throw notFound(`ABAC policy '${rawId}' not found`);
      }

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "abac_policy",
        entity_id: policyId,
        event_type: "abac_policy.deleted",
        payload: {},
      });

      return reply.status(204).send();
    },
  };
}
