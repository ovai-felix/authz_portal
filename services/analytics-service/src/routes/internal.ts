import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { MetricsAggregator } from "../services/metrics-aggregator";
import { AnomalyDetector } from "../detectors/anomaly-detector";
import { IngestEventSchema } from "../schemas/analytics.schemas";

export async function registerInternalRoutes(
  app: FastifyInstance,
  opts: {
    metricsAggregator: MetricsAggregator;
    anomalyDetector: AnomalyDetector;
  }
): Promise<void> {
  app.post(
    "/internal/analytics/events",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const body = IngestEventSchema.parse(request.body);

      // Process metrics (fire-and-forget-ish, but we await for data consistency)
      await opts.metricsAggregator.processEvent(body);

      // Run anomaly detection
      const anomalies = await opts.anomalyDetector.analyzeEvent(body);

      return reply.status(201).send({
        processed: true,
        anomalies_detected: anomalies.length,
      });
    }
  );
}
