import { FastifyInstance } from "fastify";
import { ComplianceRepository } from "../repositories/compliance.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { FixRegistry } from "../fixes/registry";
import { ValidatorRegistry } from "../validators/registry";
import { ScoringEngine } from "../services/scoring-engine";
import { createAutoFixHandlers } from "../handlers/auto-fix.handler";

export async function registerAutoFixRoutes(
  app: FastifyInstance,
  opts: {
    repo: ComplianceRepository;
    auditEmitter: AuditEmitter;
    fixRegistry: FixRegistry;
    validatorRegistry: ValidatorRegistry;
    scoringEngine: ScoringEngine;
  }
): Promise<void> {
  const handlers = createAutoFixHandlers(
    opts.repo,
    opts.auditEmitter,
    opts.fixRegistry,
    opts.validatorRegistry,
    opts.scoringEngine
  );

  app.post("/authz/v2/compliance/auto-fix", handlers.autoFix);
  app.post("/authz/v2/compliance/auto-fix-all", handlers.autoFixAll);
}
