import { FastifyInstance } from "fastify";
import { ABACRepository } from "../repositories/abac.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { createABACHandlers } from "../handlers/abac.handler";

export async function registerABACRoutes(
  app: FastifyInstance,
  opts: { repo: ABACRepository; auditEmitter: AuditEmitter }
): Promise<void> {
  const handlers = createABACHandlers(opts.repo, opts.auditEmitter);

  app.get("/authz/v2/abac-policies", handlers.listABACPolicies);
  app.post("/authz/v2/abac-policies", handlers.createABACPolicy);
  app.get("/authz/v2/abac-policies/:policyId", handlers.getABACPolicy);
  app.put("/authz/v2/abac-policies/:policyId", handlers.updateABACPolicy);
  app.delete("/authz/v2/abac-policies/:policyId", handlers.deleteABACPolicy);
}
