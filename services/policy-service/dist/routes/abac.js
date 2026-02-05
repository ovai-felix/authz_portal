"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerABACRoutes = registerABACRoutes;
const abac_handler_1 = require("../handlers/abac.handler");
async function registerABACRoutes(app, opts) {
    const handlers = (0, abac_handler_1.createABACHandlers)(opts.repo, opts.auditEmitter);
    app.get("/authz/v2/abac-policies", handlers.listABACPolicies);
    app.post("/authz/v2/abac-policies", handlers.createABACPolicy);
    app.get("/authz/v2/abac-policies/:policyId", handlers.getABACPolicy);
    app.put("/authz/v2/abac-policies/:policyId", handlers.updateABACPolicy);
    app.delete("/authz/v2/abac-policies/:policyId", handlers.deleteABACPolicy);
}
