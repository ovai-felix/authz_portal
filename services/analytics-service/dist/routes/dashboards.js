"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerDashboardRoutes = registerDashboardRoutes;
const analytics_schemas_1 = require("../schemas/analytics.schemas");
async function registerDashboardRoutes(app, opts) {
    app.get("/authz/v2/analytics/dashboards/executive", async (request, reply) => {
        const query = analytics_schemas_1.DashboardQuerySchema.parse(request.query);
        const tenantId = request.tenantId;
        const data = await opts.repo.getExecutiveDashboard(tenantId, query.period);
        return reply.send(data);
    });
    app.get("/authz/v2/analytics/dashboards/policy-performance", async (request, reply) => {
        const query = analytics_schemas_1.DashboardQuerySchema.parse(request.query);
        const tenantId = request.tenantId;
        const data = await opts.repo.getPolicyPerformance(tenantId, query.period);
        return reply.send({ data });
    });
    app.get("/authz/v2/analytics/dashboards/security", async (request, reply) => {
        const query = analytics_schemas_1.DashboardQuerySchema.parse(request.query);
        const tenantId = request.tenantId;
        const data = await opts.repo.getSecurityDashboard(tenantId, query.period);
        return reply.send(data);
    });
}
