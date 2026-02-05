"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerGovernanceRoutes = registerGovernanceRoutes;
const governance_handler_1 = require("../handlers/governance.handler");
async function registerGovernanceRoutes(app, opts) {
    const handlers = (0, governance_handler_1.createGovernanceHandlers)(opts.repo, opts.complianceRepo, opts.auditEmitter);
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
