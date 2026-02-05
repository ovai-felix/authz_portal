"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerAutoFixRoutes = registerAutoFixRoutes;
const auto_fix_handler_1 = require("../handlers/auto-fix.handler");
async function registerAutoFixRoutes(app, opts) {
    const handlers = (0, auto_fix_handler_1.createAutoFixHandlers)(opts.repo, opts.auditEmitter, opts.fixRegistry, opts.validatorRegistry, opts.scoringEngine);
    app.post("/authz/v2/compliance/auto-fix", handlers.autoFix);
    app.post("/authz/v2/compliance/auto-fix-all", handlers.autoFixAll);
}
