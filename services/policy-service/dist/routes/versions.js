"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerVersionRoutes = registerVersionRoutes;
const version_handler_1 = require("../handlers/version.handler");
async function registerVersionRoutes(app, opts) {
    const handlers = (0, version_handler_1.createVersionHandlers)(opts.repo, opts.auditEmitter);
    app.get("/authz/v2/policies/:policyId/versions", handlers.listVersions);
    app.get("/authz/v2/policies/:policyId/versions/:version", handlers.getVersion);
    app.get("/authz/v2/policies/:policyId/diff", handlers.diffVersions);
    app.post("/authz/v2/policies/:policyId/rollback", handlers.rollback);
}
