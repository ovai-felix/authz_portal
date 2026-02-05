import { FastifyInstance } from "fastify";
import { PolicyRepository } from "../repositories/policy.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { createVersionHandlers } from "../handlers/version.handler";

export async function registerVersionRoutes(
  app: FastifyInstance,
  opts: { repo: PolicyRepository; auditEmitter: AuditEmitter }
): Promise<void> {
  const handlers = createVersionHandlers(opts.repo, opts.auditEmitter);

  app.get("/authz/v2/policies/:policyId/versions", handlers.listVersions);
  app.get("/authz/v2/policies/:policyId/versions/:version", handlers.getVersion);
  app.get("/authz/v2/policies/:policyId/diff", handlers.diffVersions);
  app.post("/authz/v2/policies/:policyId/rollback", handlers.rollback);
}
