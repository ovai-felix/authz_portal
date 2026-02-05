"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerPlaygroundRoutes = registerPlaygroundRoutes;
const playground_session_service_1 = require("../services/playground-session.service");
const playground_handler_1 = require("../handlers/playground.handler");
async function registerPlaygroundRoutes(app, opts) {
    const sessionService = new playground_session_service_1.PlaygroundSessionService(opts.redis);
    const handlers = (0, playground_handler_1.createPlaygroundHandlers)(sessionService, opts.auditEmitter);
    app.post("/authz/v2/playground/sessions", handlers.saveSession);
    app.get("/authz/v2/playground/sessions/:sessionId", handlers.loadSession);
    app.delete("/authz/v2/playground/sessions/:sessionId", handlers.deleteSession);
}
