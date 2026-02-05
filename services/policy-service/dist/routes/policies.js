"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerPolicyRoutes = registerPolicyRoutes;
const policy_handler_1 = require("../handlers/policy.handler");
async function registerPolicyRoutes(app, opts) {
    const handlers = (0, policy_handler_1.createPolicyHandlers)(opts.repo, opts.auditEmitter);
    app.get("/authz/v2/policies", handlers.listPolicies);
    app.post("/authz/v2/policies", handlers.createPolicy);
    app.get("/authz/v2/policies/:policyId", handlers.getPolicy);
    app.put("/authz/v2/policies/:policyId/versions/:version", handlers.updatePolicyDraft);
    app.post("/authz/v2/policies/:policyId/publish", handlers.publishPolicy);
}
