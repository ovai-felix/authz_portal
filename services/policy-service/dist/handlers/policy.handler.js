"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPolicyHandlers = createPolicyHandlers;
const policy_schemas_1 = require("../schemas/policy.schemas");
const common_middleware_1 = require("@idme/common-middleware");
function serializePolicy(policy) {
    return {
        id: (0, common_middleware_1.toPublicId)("pol", policy.id),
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
                id: (0, common_middleware_1.toPublicId)("pv", policy.current_version_detail.id),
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
function createPolicyHandlers(repo, auditEmitter) {
    return {
        async listPolicies(request, reply) {
            const query = policy_schemas_1.ListPoliciesQuerySchema.parse(request.query);
            const tenantId = request.tenantId;
            const { cursor, size } = (0, common_middleware_1.parsePaginationParams)({ cursor: query.cursor, size: query.size });
            const result = await repo.list(tenantId, cursor, size);
            return reply.send({
                data: result.data.map((p) => ({
                    id: (0, common_middleware_1.toPublicId)("pol", p.id),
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
        async createPolicy(request, reply) {
            const body = policy_schemas_1.CreatePolicyRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            // Check for name conflict
            const existing = await repo.findByName(tenantId, body.name);
            if (existing) {
                throw (0, common_middleware_1.conflict)(`Policy with name '${body.name}' already exists`);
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
        async getPolicy(request, reply) {
            const { policyId: rawId } = policy_schemas_1.PolicyIdParamSchema.parse(request.params);
            const policyId = rawId.startsWith("pol_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
            const tenantId = request.tenantId;
            const policy = await repo.findById(tenantId, policyId);
            if (!policy) {
                throw (0, common_middleware_1.notFound)(`Policy '${rawId}' not found`);
            }
            return reply.send(serializePolicy(policy));
        },
        async updatePolicyDraft(request, reply) {
            const { policyId: rawId, version } = policy_schemas_1.PolicyVersionParamSchema.parse(request.params);
            const policyId = rawId.startsWith("pol_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
            const body = policy_schemas_1.UpdatePolicyVersionRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            const updated = await repo.updateVersion(tenantId, policyId, version, body);
            if (!updated) {
                throw (0, common_middleware_1.badRequest)("Update failed: policy version not found or hash mismatch (optimistic lock conflict)");
            }
            auditEmitter.emit({
                tenant_id: tenantId,
                entity_type: "policy",
                entity_id: policyId,
                event_type: "policy.version_updated",
                payload: { version, revision: updated.revision }
            });
            return reply.send({
                id: (0, common_middleware_1.toPublicId)("pv", updated.id),
                version: updated.version,
                definition_yaml: updated.definition_yaml,
                change_notes: updated.change_notes,
                hash: updated.hash,
                revision: updated.revision,
                created_at: updated.created_at
            });
        },
        async publishPolicy(request, reply) {
            const { policyId: rawId } = policy_schemas_1.PolicyIdParamSchema.parse(request.params);
            const policyId = rawId.startsWith("pol_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
            const body = policy_schemas_1.PublishPolicyRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            const policy = await repo.publishVersion(tenantId, policyId, body.approved_by);
            if (!policy) {
                throw (0, common_middleware_1.notFound)(`Policy '${rawId}' not found`);
            }
            auditEmitter.emit({
                tenant_id: tenantId,
                entity_type: "policy",
                entity_id: policyId,
                event_type: "policy.published",
                payload: { approved_by: body.approved_by, version: policy.current_version }
            });
            return reply.send(serializePolicy(policy));
        }
    };
}
