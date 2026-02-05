"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createGovernanceHandlers = createGovernanceHandlers;
const compliance_schemas_1 = require("../schemas/compliance.schemas");
const common_middleware_1 = require("@idme/common-middleware");
function createGovernanceHandlers(repo, complianceRepo, auditEmitter) {
    return {
        // Retention Policies
        async listRetentionPolicies(request, reply) {
            const tenantId = request.tenantId;
            const policies = await repo.listRetentionPolicies(tenantId);
            return reply.send({ data: policies });
        },
        async createRetentionPolicy(request, reply) {
            const body = compliance_schemas_1.RetentionPolicyRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            const policy = await repo.createRetentionPolicy(tenantId, body);
            auditEmitter.emit({
                tenant_id: tenantId,
                entity_type: "data_retention_policy",
                entity_id: policy.id,
                event_type: "governance.retention_policy_created",
                payload: { entity_type: body.entity_type, retention_days: body.retention_days },
            });
            return reply.status(201).send(policy);
        },
        async updateRetentionPolicy(request, reply) {
            const { id } = request.params;
            const body = compliance_schemas_1.RetentionPolicyRequestSchema.partial().parse(request.body);
            const tenantId = request.tenantId;
            const policy = await repo.updateRetentionPolicy(tenantId, id, body);
            if (!policy) {
                return reply.status(404).send({ message: "Retention policy not found" });
            }
            return reply.send(policy);
        },
        // Data Classifications
        async listDataClassifications(request, reply) {
            const tenantId = request.tenantId;
            const query = request.query;
            const tags = await repo.listDataClassifications(tenantId, query);
            return reply.send({ data: tags });
        },
        async createDataClassification(request, reply) {
            const body = compliance_schemas_1.DataClassificationRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            const tag = await repo.createDataClassification(tenantId, body);
            auditEmitter.emit({
                tenant_id: tenantId,
                entity_type: "data_classification",
                entity_id: tag.id,
                event_type: "governance.data_classified",
                payload: { entity_type: body.entity_type, entity_id: body.entity_id, classification: body.classification },
            });
            return reply.status(201).send(tag);
        },
        async deleteDataClassification(request, reply) {
            const body = compliance_schemas_1.DataClassificationDeleteSchema.parse(request.body);
            const tenantId = request.tenantId;
            const deleted = await repo.deleteDataClassification(tenantId, body.entity_type, body.entity_id);
            if (!deleted) {
                return reply.status(404).send({ message: "Classification not found" });
            }
            return reply.status(204).send();
        },
        // Audit Documents
        async generateDocument(request, reply) {
            const body = compliance_schemas_1.GenerateDocumentRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            // Gather compliance data for the report
            const scores = await complianceRepo.getAggregateScores(tenantId, {
                framework_code: body.framework_code,
            });
            const content = {
                generated_at: new Date().toISOString(),
                document_type: body.document_type,
                framework_code: body.framework_code,
                compliance_summary: scores.map((s) => ({
                    framework: s.framework_code,
                    framework_name: s.framework_name,
                    score: s.latest_score,
                    compliant: s.compliant,
                    last_validated: s.last_validated,
                    validation_count: s.validation_count,
                })),
                overall_compliance: scores.length > 0
                    ? Math.round(scores.reduce((sum, s) => sum + s.latest_score, 0) / scores.length)
                    : 0,
                frameworks_compliant: scores.filter((s) => s.compliant).length,
                frameworks_total: scores.length,
            };
            const doc = await repo.createAuditDocument(tenantId, {
                title: body.title,
                document_type: body.document_type,
                framework_code: body.framework_code,
                content,
                generated_by: body.generated_by,
            });
            auditEmitter.emit({
                tenant_id: tenantId,
                entity_type: "audit_document",
                entity_id: doc.id,
                event_type: "governance.document_generated",
                payload: { title: body.title, document_type: body.document_type },
            });
            return reply.status(201).send({
                id: (0, common_middleware_1.toPublicId)("adoc", doc.id),
                title: doc.title,
                document_type: doc.document_type,
                framework_code: doc.framework_code,
                content: doc.content,
                created_at: doc.created_at,
            });
        },
        async listDocuments(request, reply) {
            const query = compliance_schemas_1.ListDocumentsQuerySchema.parse(request.query);
            const tenantId = request.tenantId;
            const { cursor, size } = (0, common_middleware_1.parsePaginationParams)({ cursor: query.cursor, size: query.size });
            const result = await repo.listAuditDocuments(tenantId, { cursor, size });
            return reply.send({
                data: result.data.map((d) => ({
                    id: (0, common_middleware_1.toPublicId)("adoc", d.id),
                    title: d.title,
                    document_type: d.document_type,
                    framework_code: d.framework_code,
                    created_at: d.created_at,
                })),
                pagination: {
                    next_cursor: result.next_cursor,
                    has_more: result.has_more,
                    size: result.data.length,
                },
            });
        },
    };
}
