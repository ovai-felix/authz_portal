"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PerformanceQuerySchema = exports.DecisionsQuerySchema = exports.MetricsQuerySchema = exports.ResolveAlertSchema = exports.AcknowledgeAlertSchema = exports.AlertIdParamSchema = exports.AlertListQuerySchema = exports.DashboardQuerySchema = exports.IngestEventSchema = void 0;
const zod_1 = require("zod");
exports.IngestEventSchema = zod_1.z.object({
    tenant_id: zod_1.z.string().uuid(),
    event_type: zod_1.z.string().min(1),
    entity_type: zod_1.z.string().min(1),
    entity_id: zod_1.z.string().min(1),
    payload: zod_1.z.record(zod_1.z.unknown()).default({}),
    timestamp: zod_1.z.string().optional(),
});
exports.DashboardQuerySchema = zod_1.z.object({
    period: zod_1.z.enum(["24h", "7d", "30d"]).default("24h"),
});
exports.AlertListQuerySchema = zod_1.z.object({
    cursor: zod_1.z.string().optional(),
    size: zod_1.z.coerce.number().int().min(1).max(100).optional(),
    status: zod_1.z.string().optional(),
    severity: zod_1.z.string().optional(),
});
exports.AlertIdParamSchema = zod_1.z.object({
    alertId: zod_1.z.string().min(1),
});
exports.AcknowledgeAlertSchema = zod_1.z.object({
    acknowledged_by: zod_1.z.string().uuid(),
});
exports.ResolveAlertSchema = zod_1.z.object({
    resolved_by: zod_1.z.string().uuid(),
    status: zod_1.z.enum(["resolved", "false_positive"]).default("resolved"),
    resolution_notes: zod_1.z.string().optional(),
});
exports.MetricsQuerySchema = zod_1.z.object({
    metric_name: zod_1.z.string().optional(),
    from: zod_1.z.string().optional(),
    to: zod_1.z.string().optional(),
    limit: zod_1.z.coerce.number().int().min(1).max(5000).optional(),
});
exports.DecisionsQuerySchema = zod_1.z.object({
    period: zod_1.z.enum(["1h", "24h", "7d", "30d"]).default("24h"),
});
exports.PerformanceQuerySchema = zod_1.z.object({
    period: zod_1.z.enum(["1h", "24h", "7d", "30d"]).default("24h"),
});
