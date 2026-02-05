"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createABACHandlers = createABACHandlers;
const abac_schemas_1 = require("../schemas/abac.schemas");
const common_middleware_1 = require("@idme/common-middleware");
function serializeABACPolicy(policy) {
    return {
        id: (0, common_middleware_1.toPublicId)("abac", policy.id),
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
function createABACHandlers(repo, auditEmitter) {
    return {
        async listABACPolicies(request, reply) {
            const query = abac_schemas_1.ListABACPoliciesQuerySchema.parse(request.query);
            const tenantId = request.tenantId;
            const { cursor, size } = (0, common_middleware_1.parsePaginationParams)({ cursor: query.cursor, size: query.size });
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
        async createABACPolicy(request, reply) {
            const body = abac_schemas_1.CreateABACPolicyRequestSchema.parse(request.body);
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
        async getABACPolicy(request, reply) {
            const { policyId: rawId } = abac_schemas_1.ABACPolicyIdParamSchema.parse(request.params);
            const policyId = rawId.startsWith("abac_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
            const tenantId = request.tenantId;
            const policy = await repo.findById(tenantId, policyId);
            if (!policy) {
                throw (0, common_middleware_1.notFound)(`ABAC policy '${rawId}' not found`);
            }
            return reply.send(serializeABACPolicy(policy));
        },
        async updateABACPolicy(request, reply) {
            const { policyId: rawId } = abac_schemas_1.ABACPolicyIdParamSchema.parse(request.params);
            const policyId = rawId.startsWith("abac_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
            const body = abac_schemas_1.UpdateABACPolicyRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            const policy = await repo.update(tenantId, policyId, body);
            if (!policy) {
                throw (0, common_middleware_1.notFound)(`ABAC policy '${rawId}' not found`);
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
        async deleteABACPolicy(request, reply) {
            const { policyId: rawId } = abac_schemas_1.ABACPolicyIdParamSchema.parse(request.params);
            const policyId = rawId.startsWith("abac_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
            const tenantId = request.tenantId;
            const deleted = await repo.delete(tenantId, policyId);
            if (!deleted) {
                throw (0, common_middleware_1.notFound)(`ABAC policy '${rawId}' not found`);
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
