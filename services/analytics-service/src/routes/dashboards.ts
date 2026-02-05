import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { AnalyticsRepository } from "../repositories/analytics.repository";
import { DashboardQuerySchema } from "../schemas/analytics.schemas";

export async function registerDashboardRoutes(
  app: FastifyInstance,
  opts: { repo: AnalyticsRepository }
): Promise<void> {
  app.get(
    "/authz/v2/analytics/dashboards/executive",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = DashboardQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const data = await opts.repo.getExecutiveDashboard(tenantId, query.period);
      return reply.send(data);
    }
  );

  app.get(
    "/authz/v2/analytics/dashboards/policy-performance",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = DashboardQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const data = await opts.repo.getPolicyPerformance(tenantId, query.period);
      return reply.send({ data });
    }
  );

  app.get(
    "/authz/v2/analytics/dashboards/security",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = DashboardQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const data = await opts.repo.getSecurityDashboard(tenantId, query.period);
      return reply.send(data);
    }
  );
}
