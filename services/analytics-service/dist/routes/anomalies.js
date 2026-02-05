"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerAnomalyRoutes = registerAnomalyRoutes;
const analytics_schemas_1 = require("../schemas/analytics.schemas");
const common_middleware_1 = require("@idme/common-middleware");
async function registerAnomalyRoutes(app, opts) {
    app.get("/authz/v2/analytics/anomalies", async (request, reply) => {
        const query = analytics_schemas_1.AlertListQuerySchema.parse(request.query);
        const tenantId = request.tenantId;
        const { cursor, size } = (0, common_middleware_1.parsePaginationParams)({
            cursor: query.cursor,
            size: query.size,
        });
        const result = await opts.repo.listAlerts(tenantId, {
            cursor,
            size,
            status: query.status,
            severity: query.severity,
        });
        return reply.send({
            data: result.data.map((a) => ({
                id: (0, common_middleware_1.toPublicId)("alert", a.id),
                alert_type: a.alert_type,
                severity: a.severity,
                title: a.title,
                description: a.description,
                risk_score: a.risk_score,
                status: a.status,
                metadata: a.metadata,
                created_at: a.created_at,
                updated_at: a.updated_at,
            })),
            pagination: {
                next_cursor: result.next_cursor,
                has_more: result.has_more,
                size: result.data.length,
            },
        });
    });
    app.get("/authz/v2/analytics/anomalies/:alertId", async (request, reply) => {
        const { alertId: rawId } = analytics_schemas_1.AlertIdParamSchema.parse(request.params);
        const alertId = rawId.startsWith("alert_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
        const tenantId = request.tenantId;
        const alert = await opts.repo.getAlert(tenantId, alertId);
        if (!alert) {
            throw (0, common_middleware_1.notFound)(`Alert '${rawId}' not found`);
        }
        return reply.send({
            id: (0, common_middleware_1.toPublicId)("alert", alert.id),
            alert_type: alert.alert_type,
            severity: alert.severity,
            title: alert.title,
            description: alert.description,
            risk_score: alert.risk_score,
            status: alert.status,
            metadata: alert.metadata,
            acknowledged_by: alert.acknowledged_by,
            acknowledged_at: alert.acknowledged_at,
            resolved_by: alert.resolved_by,
            resolved_at: alert.resolved_at,
            resolution_notes: alert.resolution_notes,
            created_at: alert.created_at,
            updated_at: alert.updated_at,
        });
    });
    app.post("/authz/v2/analytics/anomalies/:alertId/acknowledge", async (request, reply) => {
        const { alertId: rawId } = analytics_schemas_1.AlertIdParamSchema.parse(request.params);
        const alertId = rawId.startsWith("alert_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
        const body = analytics_schemas_1.AcknowledgeAlertSchema.parse(request.body);
        const tenantId = request.tenantId;
        const alert = await opts.repo.acknowledgeAlert(tenantId, alertId, body.acknowledged_by);
        if (!alert) {
            throw (0, common_middleware_1.notFound)(`Alert '${rawId}' not found or already acknowledged`);
        }
        return reply.send({
            id: (0, common_middleware_1.toPublicId)("alert", alert.id),
            status: alert.status,
            acknowledged_by: alert.acknowledged_by,
            acknowledged_at: alert.acknowledged_at,
        });
    });
    app.post("/authz/v2/analytics/anomalies/:alertId/resolve", async (request, reply) => {
        const { alertId: rawId } = analytics_schemas_1.AlertIdParamSchema.parse(request.params);
        const alertId = rawId.startsWith("alert_") ? (0, common_middleware_1.stripPrefix)(rawId) : rawId;
        const body = analytics_schemas_1.ResolveAlertSchema.parse(request.body);
        const tenantId = request.tenantId;
        const alert = await opts.repo.resolveAlert(tenantId, alertId, body);
        if (!alert) {
            throw (0, common_middleware_1.notFound)(`Alert '${rawId}' not found or already resolved`);
        }
        return reply.send({
            id: (0, common_middleware_1.toPublicId)("alert", alert.id),
            status: alert.status,
            resolved_by: alert.resolved_by,
            resolved_at: alert.resolved_at,
            resolution_notes: alert.resolution_notes,
        });
    });
}
