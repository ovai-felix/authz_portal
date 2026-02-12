import { FastifyInstance } from "fastify";
import { PolicyRepository } from "../repositories/policy.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { createPolicyHandlers } from "../handlers/policy.handler";

export async function registerPolicyRoutes(
  app: FastifyInstance,
  opts: { repo: PolicyRepository; auditEmitter: AuditEmitter }
): Promise<void> {
  const handlers = createPolicyHandlers(opts.repo, opts.auditEmitter);

  app.get("/authz/v2/policies", handlers.listPolicies);

  app.post("/authz/v2/policies", handlers.createPolicy);

  app.get("/authz/v2/policies/:policyId", handlers.getPolicy);

  app.put(
    "/authz/v2/policies/:policyId/versions/:version",
    handlers.updatePolicyDraft
  );

  app.post(
    "/authz/v2/policies/:policyId/publish",
    handlers.publishPolicy
  );

  // Lifecycle transitions
  app.post("/authz/v2/policies/:policyId/review", handlers.reviewPolicy);
  app.post("/authz/v2/policies/:policyId/approve", handlers.approvePolicy);
  app.post("/authz/v2/policies/:policyId/deprecate", handlers.deprecatePolicy);
  app.post("/authz/v2/policies/:policyId/shadow", handlers.shadowPolicy);
  app.post("/authz/v2/policies/:policyId/revoke", handlers.revokePolicy);
}
