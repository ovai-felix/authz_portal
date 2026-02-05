"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPlaygroundHandlers = createPlaygroundHandlers;
const zod_1 = require("zod");
const common_middleware_1 = require("@idme/common-middleware");
const SaveSessionSchema = zod_1.z.object({
    id: zod_1.z.string().min(1),
    policy_yaml: zod_1.z.string().default(""),
    scenarios: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string(),
        resource: zod_1.z.string(),
        action: zod_1.z.string(),
        attributes: zod_1.z.record(zod_1.z.string()).optional(),
        expected_allowed: zod_1.z.boolean().optional(),
    })).default([]),
    results: zod_1.z.array(zod_1.z.unknown()).optional(),
    active_tab: zod_1.z.string().default("editor"),
    ttl: zod_1.z.string().optional(),
});
const SessionIdParamSchema = zod_1.z.object({
    sessionId: zod_1.z.string().min(1),
});
function createPlaygroundHandlers(sessionService, auditEmitter) {
    return {
        async saveSession(request, reply) {
            const body = SaveSessionSchema.parse(request.body);
            const tenantId = request.tenantId;
            const userId = request.headers["x-authz-user-id"] || "";
            const session = {
                id: body.id,
                tenant_id: tenantId,
                user_id: userId,
                policy_yaml: body.policy_yaml,
                scenarios: body.scenarios,
                results: body.results,
                active_tab: body.active_tab,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                expires_at: "",
            };
            await sessionService.save(session, body.ttl);
            auditEmitter.emit({
                tenant_id: tenantId,
                entity_type: "playground",
                entity_id: body.id,
                event_type: "playground.session_created",
                payload: { session_id: body.id },
            });
            return reply.status(201).send({
                id: session.id,
                expires_at: session.expires_at,
            });
        },
        async loadSession(request, reply) {
            const { sessionId } = SessionIdParamSchema.parse(request.params);
            const session = await sessionService.load(sessionId);
            if (!session) {
                throw (0, common_middleware_1.notFound)(`Playground session '${sessionId}' not found`);
            }
            return reply.send(session);
        },
        async deleteSession(request, reply) {
            const { sessionId } = SessionIdParamSchema.parse(request.params);
            const deleted = await sessionService.delete(sessionId);
            if (!deleted) {
                throw (0, common_middleware_1.notFound)(`Playground session '${sessionId}' not found`);
            }
            return reply.status(204).send();
        },
    };
}
