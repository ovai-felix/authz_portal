import { FastifyInstance } from "fastify";
import { GovernanceRepository } from "../repositories/governance.repository";
import { ComplianceRepository } from "../repositories/compliance.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { createGovernanceHandlers } from "../handlers/governance.handler";

export async function registerGovernanceRoutes(
  app: FastifyInstance,
  opts: {
    repo: GovernanceRepository;
    complianceRepo: ComplianceRepository;
    auditEmitter: AuditEmitter;
  }
): Promise<void> {
  const handlers = createGovernanceHandlers(opts.repo, opts.complianceRepo, opts.auditEmitter);

  // Retention policies
  app.get("/authz/v2/compliance/retention-policies", handlers.listRetentionPolicies);
  app.post("/authz/v2/compliance/retention-policies", handlers.createRetentionPolicy);
  app.put("/authz/v2/compliance/retention-policies/:id", handlers.updateRetentionPolicy);

  // Data classifications
  app.get("/authz/v2/compliance/data-classifications", handlers.listDataClassifications);
  app.post("/authz/v2/compliance/data-classifications", handlers.createDataClassification);
  app.delete("/authz/v2/compliance/data-classifications", handlers.deleteDataClassification);

  // Audit documents
  app.post("/authz/v2/compliance/documents/generate", handlers.generateDocument);
  app.get("/authz/v2/compliance/documents", handlers.listDocuments);
}
