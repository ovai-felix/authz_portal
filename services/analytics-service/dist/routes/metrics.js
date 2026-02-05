"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerMetricsRoutes = registerMetricsRoutes;
const analytics_schemas_1 = require("../schemas/analytics.schemas");
async function registerMetricsRoutes(app, opts) {
    app.get("/authz/v2/analytics/metrics", async (request, reply) => {
        const query = analytics_schemas_1.MetricsQuerySchema.parse(request.query);
        const tenantId = request.tenantId;
        const data = await opts.repo.getMetrics(tenantId, query);
        return reply.send({ data });
    });
    app.get("/authz/v2/analytics/decisions", async (request, reply) => {
        const query = analytics_schemas_1.DecisionsQuerySchema.parse(request.query);
        const tenantId = request.tenantId;
        const dashboard = await opts.repo.getExecutiveDashboard(tenantId, query.period);
        return reply.send({
            total: dashboard.total_requests,
            allowed: dashboard.allowed_requests,
            denied: dashboard.denied_requests,
            allow_rate: dashboard.allow_rate,
        });
    });
    app.get("/authz/v2/analytics/performance", async (request, reply) => {
        const query = analytics_schemas_1.PerformanceQuerySchema.parse(request.query);
        const tenantId = request.tenantId;
        const dashboard = await opts.repo.getExecutiveDashboard(tenantId, query.period);
        return reply.send({
            p95_latency: dashboard.p95_latency,
            availability: dashboard.availability,
            total_requests: dashboard.total_requests,
        });
    });
}
