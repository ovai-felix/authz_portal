import { FastifyInstance } from "fastify";
import { AuditRepository } from "../repositories/audit.repository";
import { createAuditHandlers } from "../handlers/audit.handler";

export async function registerAuditEventRoutes(
  app: FastifyInstance,
  opts: { repo: AuditRepository; analyticsServiceUrl?: string }
): Promise<void> {
  const handlers = createAuditHandlers(opts.repo, opts.analyticsServiceUrl);

  // External query endpoint (exposed via Kong)
  app.get("/authz/v2/audit/events", handlers.listEvents);

  // Decision events (exposed via Kong)
  app.get("/authz/v2/audit/decisions", handlers.listDecisionEvents);
  app.post("/authz/v2/audit/decisions", handlers.ingestDecisionEvent);
}
