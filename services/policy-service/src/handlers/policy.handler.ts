import { FastifyRequest, FastifyReply } from "fastify";
import { PolicyRepository } from "../repositories/policy.repository";
import { AuditEmitter } from "../services/audit-emitter";
import {
  CreatePolicyRequestSchema,
  UpdatePolicyVersionRequestSchema,
  PublishPolicyRequestSchema,
  PolicyIdParamSchema,
  PolicyVersionParamSchema,
  ListPoliciesQuerySchema,
  LifecycleTransitionSchema,
  DeprecatePolicySchema,
} from "../schemas/policy.schemas";
import { notFound, conflict, badRequest, toPublicId, stripPrefix, parsePaginationParams } from "@idme/common-middleware";

function serializePolicy(policy: {
  id: string;
  tenant_id: string;
  type: string;
  name: string;
  status: string;
  hash: string;
  current_version: number;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  current_version_detail?: {
    id: string;
    policy_id: string;
    version: number;
    definition_yaml: string;
    change_notes: string | null;
    hash: string;
    approved_by: string | null;
    approved_at: Date | null;
    created_by: string;
    created_at: Date;
    revision: number;
  } | null;
}) {
  return {
    id: toPublicId("pol", policy.id),
    tenant_id: policy.tenant_id,
    type: policy.type,
    name: policy.name,
    status: policy.status,
    hash: policy.hash,
    current_version: policy.current_version,
    created_by: policy.created_by,
    created_at: policy.created_at,
    updated_at: policy.updated_at,
    ...(policy.current_version_detail && {
      current_version_detail: {
        id: toPublicId("pv", policy.current_version_detail.id),
        version: policy.current_version_detail.version,
        definition_yaml: policy.current_version_detail.definition_yaml,
        change_notes: policy.current_version_detail.change_notes,
        hash: policy.current_version_detail.hash,
        approved_by: policy.current_version_detail.approved_by,
        approved_at: policy.current_version_detail.approved_at,
        created_by: policy.current_version_detail.created_by,
        created_at: policy.current_version_detail.created_at,
        revision: policy.current_version_detail.revision
      }
    })
  };
}

export function createPolicyHandlers(repo: PolicyRepository, auditEmitter: AuditEmitter) {
  return {
    async listPolicies(request: FastifyRequest, reply: FastifyReply) {
      const query = ListPoliciesQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const { cursor, size } = parsePaginationParams({ cursor: query.cursor, size: query.size });

      const result = await repo.list(tenantId, cursor, size);

      return reply.send({
        data: result.data.map((p) => ({
          id: toPublicId("pol", p.id),
          tenant_id: p.tenant_id,
          type: p.type,
          name: p.name,
          status: p.status,
          hash: p.hash,
          current_version: p.current_version,
          created_by: p.created_by,
          created_at: p.created_at,
          updated_at: p.updated_at
        })),
        pagination: {
          next_cursor: result.next_cursor,
          has_more: result.has_more,
          size: result.data.length
        }
      });
    },

    async createPolicy(request: FastifyRequest, reply: FastifyReply) {
      const body = CreatePolicyRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      // Check for name conflict
      const existing = await repo.findByName(tenantId, body.name);
      if (existing) {
        throw conflict(`Policy with name '${body.name}' already exists`);
      }

      const policy = await repo.create(tenantId, body);

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "policy",
        entity_id: policy.id,
        event_type: "policy.created",
        payload: { name: body.name, type: body.type }
      });

      return reply.status(201).send(serializePolicy(policy));
    },

    async getPolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const tenantId = request.tenantId;

      const policy = await repo.findById(tenantId, policyId);
      if (!policy) {
        throw notFound(`Policy '${rawId}' not found`);
      }

      return reply.send(serializePolicy(policy));
    },

    async updatePolicyDraft(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId, version } = PolicyVersionParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const body = UpdatePolicyVersionRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const updated = await repo.updateVersion(tenantId, policyId, version, body);
      if (!updated) {
        throw badRequest("Update failed: policy version not found or hash mismatch (optimistic lock conflict)");
      }

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "policy",
        entity_id: policyId,
        event_type: "policy.version_updated",
        payload: { version, revision: updated.revision }
      });

      return reply.send({
        id: toPublicId("pv", updated.id),
        version: updated.version,
        definition_yaml: updated.definition_yaml,
        change_notes: updated.change_notes,
        hash: updated.hash,
        revision: updated.revision,
        created_at: updated.created_at
      });
    },

    async publishPolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const body = PublishPolicyRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const policy = await repo.publishVersion(tenantId, policyId, body.approved_by);
      if (!policy) {
        throw notFound(`Policy '${rawId}' not found`);
      }

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "policy",
        entity_id: policyId,
        event_type: "policy.published",
        payload: { approved_by: body.approved_by, version: policy.current_version }
      });

      return reply.send(serializePolicy(policy));
    },

    // -----------------------------------------------------------------------
    // Lifecycle transitions
    // -----------------------------------------------------------------------

    async reviewPolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const body = LifecycleTransitionSchema.parse(request.body);
      const tenantId = request.tenantId;

      const policy = await repo.transitionStatus(tenantId, policyId, "in_review", body.actor_id, { comment: body.comment });
      if (!policy) throw notFound(`Policy '${rawId}' not found`);

      auditEmitter.emit({
        tenant_id: tenantId, entity_type: "policy", entity_id: policyId,
        event_type: "policy.submitted_for_review", payload: { actor_id: body.actor_id },
      });
      return reply.send(serializePolicy(policy));
    },

    async approvePolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const body = LifecycleTransitionSchema.parse(request.body);
      const tenantId = request.tenantId;

      const policy = await repo.transitionStatus(tenantId, policyId, "approved", body.actor_id, { comment: body.comment });
      if (!policy) throw notFound(`Policy '${rawId}' not found`);

      auditEmitter.emit({
        tenant_id: tenantId, entity_type: "policy", entity_id: policyId,
        event_type: "policy.approved", payload: { actor_id: body.actor_id },
      });
      return reply.send(serializePolicy(policy));
    },

    async deprecatePolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const body = DeprecatePolicySchema.parse(request.body);
      const tenantId = request.tenantId;

      const policy = await repo.transitionStatus(tenantId, policyId, "deprecated", body.actor_id, {
        comment: body.comment,
        replacement_policy_id: body.replacement_policy_id,
      });
      if (!policy) throw notFound(`Policy '${rawId}' not found`);

      auditEmitter.emit({
        tenant_id: tenantId, entity_type: "policy", entity_id: policyId,
        event_type: "policy.deprecated", payload: { actor_id: body.actor_id, replacement: body.replacement_policy_id },
      });
      return reply.send(serializePolicy(policy));
    },

    async shadowPolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const body = LifecycleTransitionSchema.parse(request.body);
      const tenantId = request.tenantId;

      const policy = await repo.transitionStatus(tenantId, policyId, "shadow", body.actor_id, { comment: body.comment });
      if (!policy) throw notFound(`Policy '${rawId}' not found`);

      auditEmitter.emit({
        tenant_id: tenantId, entity_type: "policy", entity_id: policyId,
        event_type: "policy.shadow_enabled", payload: { actor_id: body.actor_id },
      });
      return reply.send(serializePolicy(policy));
    },

    async revokePolicy(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const body = LifecycleTransitionSchema.parse(request.body);
      const tenantId = request.tenantId;

      const policy = await repo.transitionStatus(tenantId, policyId, "revoked", body.actor_id, { comment: body.comment });
      if (!policy) throw notFound(`Policy '${rawId}' not found`);

      auditEmitter.emit({
        tenant_id: tenantId, entity_type: "policy", entity_id: policyId,
        event_type: "policy.revoked", payload: { actor_id: body.actor_id },
      });
      return reply.send(serializePolicy(policy));
    },
  };
}
