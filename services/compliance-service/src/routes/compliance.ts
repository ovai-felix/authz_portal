import { FastifyInstance } from "fastify";
import { ComplianceRepository } from "../repositories/compliance.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { ValidatorRegistry } from "../validators/registry";
import { ScoringEngine } from "../services/scoring-engine";
import { createComplianceHandlers } from "../handlers/compliance.handler";

export async function registerComplianceRoutes(
  app: FastifyInstance,
  opts: {
    repo: ComplianceRepository;
    auditEmitter: AuditEmitter;
    validatorRegistry: ValidatorRegistry;
    scoringEngine: ScoringEngine;
  }
): Promise<void> {
  const handlers = createComplianceHandlers(
    opts.repo,
    opts.auditEmitter,
    opts.validatorRegistry,
    opts.scoringEngine
  );

  app.get("/authz/v2/compliance/frameworks", handlers.listFrameworks);
  app.post("/authz/v2/compliance/validate", handlers.validate);
  app.post("/authz/v2/compliance/validate-all", handlers.validateAll);
  app.get("/authz/v2/compliance/validations", handlers.listValidations);
  app.get("/authz/v2/compliance/validations/:validationId", handlers.getValidation);
  app.get("/authz/v2/compliance/scores", handlers.getScores);
  app.get("/authz/v2/compliance/scores/history", handlers.getScoreHistory);
}
