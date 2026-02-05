"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerComplianceRoutes = registerComplianceRoutes;
const compliance_handler_1 = require("../handlers/compliance.handler");
async function registerComplianceRoutes(app, opts) {
    const handlers = (0, compliance_handler_1.createComplianceHandlers)(opts.repo, opts.auditEmitter, opts.validatorRegistry, opts.scoringEngine);
    app.get("/authz/v2/compliance/frameworks", handlers.listFrameworks);
    app.post("/authz/v2/compliance/validate", handlers.validate);
    app.post("/authz/v2/compliance/validate-all", handlers.validateAll);
    app.get("/authz/v2/compliance/validations", handlers.listValidations);
    app.get("/authz/v2/compliance/validations/:validationId", handlers.getValidation);
    app.get("/authz/v2/compliance/scores", handlers.getScores);
    app.get("/authz/v2/compliance/scores/history", handlers.getScoreHistory);
}
