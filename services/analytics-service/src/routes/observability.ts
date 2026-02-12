import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { ObservabilityMetricsService } from "../services/observability-metrics.service";
import { z } from "zod";

const QuerySchema = z.object({
  period: z.enum(["24h", "7d", "30d"]).default("24h"),
});

export async function registerObservabilityRoutes(
  app: FastifyInstance,
  opts: { metricsService: ObservabilityMetricsService }
): Promise<void> {
  const { metricsService } = opts;

  app.get(
    "/authz/v2/analytics/observability",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = QuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const metrics = await metricsService.getMetrics(tenantId, query.period);
      return reply.send(metrics);
    }
  );
}
