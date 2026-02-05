import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { AnalyticsRepository } from "../repositories/analytics.repository";
import { MetricsQuerySchema, DecisionsQuerySchema, PerformanceQuerySchema } from "../schemas/analytics.schemas";

export async function registerMetricsRoutes(
  app: FastifyInstance,
  opts: { repo: AnalyticsRepository }
): Promise<void> {
  app.get(
    "/authz/v2/analytics/metrics",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = MetricsQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const data = await opts.repo.getMetrics(tenantId, query);
      return reply.send({ data });
    }
  );

  app.get(
    "/authz/v2/analytics/decisions",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = DecisionsQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const dashboard = await opts.repo.getExecutiveDashboard(tenantId, query.period);
      return reply.send({
        total: dashboard.total_requests,
        allowed: dashboard.allowed_requests,
        denied: dashboard.denied_requests,
        allow_rate: dashboard.allow_rate,
      });
    }
  );

  app.get(
    "/authz/v2/analytics/performance",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = PerformanceQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const dashboard = await opts.repo.getExecutiveDashboard(tenantId, query.period);
      return reply.send({
        p95_latency: dashboard.p95_latency,
        availability: dashboard.availability,
        total_requests: dashboard.total_requests,
      });
    }
  );
}
