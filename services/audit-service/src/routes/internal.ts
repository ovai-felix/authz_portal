import { FastifyInstance } from "fastify";
import { AuditRepository } from "../repositories/audit.repository";
import { createAuditHandlers } from "../handlers/audit.handler";

export async function registerInternalRoutes(
  app: FastifyInstance,
  opts: { repo: AuditRepository; analyticsServiceUrl?: string }
): Promise<void> {
  const handlers = createAuditHandlers(opts.repo, opts.analyticsServiceUrl);

  // Internal ingestion endpoint (not exposed via Kong)
  app.post("/internal/audit/events", handlers.ingestEvent);

  // Internal decision event ingestion (from authorization engine)
  app.post("/internal/audit/decisions", handlers.ingestDecisionEvent);
}
