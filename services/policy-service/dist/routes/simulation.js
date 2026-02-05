"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSimulationRoutes = registerSimulationRoutes;
const simulation_handler_1 = require("../handlers/simulation.handler");
async function registerSimulationRoutes(app, opts) {
    const handlers = (0, simulation_handler_1.createSimulationHandlers)(opts.repo, opts.auditEmitter, opts.config);
    app.post("/authz/v2/simulate", handlers.simulate);
    app.post("/authz/v2/simulate/impact", handlers.impactAnalysis);
}
