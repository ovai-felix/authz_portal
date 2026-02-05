import { FastifyInstance } from "fastify";
import { PolicyRepository } from "../repositories/policy.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { AppConfig } from "../config";
import { createSimulationHandlers } from "../handlers/simulation.handler";

export async function registerSimulationRoutes(
  app: FastifyInstance,
  opts: { repo: PolicyRepository; auditEmitter: AuditEmitter; config: AppConfig }
): Promise<void> {
  const handlers = createSimulationHandlers(opts.repo, opts.auditEmitter, opts.config);

  app.post("/authz/v2/simulate", handlers.simulate);
  app.post("/authz/v2/simulate/impact", handlers.impactAnalysis);
}
