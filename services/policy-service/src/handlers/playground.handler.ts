import { FastifyRequest, FastifyReply } from "fastify";
import { PlaygroundSessionService } from "../services/playground-session.service";
import { AuditEmitter } from "../services/audit-emitter";
import { z } from "zod";
import { notFound } from "@idme/common-middleware";

const SaveSessionSchema = z.object({
  id: z.string().min(1),
  policy_yaml: z.string().default(""),
  scenarios: z.array(z.object({
    name: z.string(),
    resource: z.string(),
    action: z.string(),
    attributes: z.record(z.string()).optional(),
    expected_allowed: z.boolean().optional(),
  })).default([]),
  results: z.array(z.unknown()).optional(),
  active_tab: z.string().default("editor"),
  ttl: z.string().optional(),
});

const SessionIdParamSchema = z.object({
  sessionId: z.string().min(1),
});

export function createPlaygroundHandlers(
  sessionService: PlaygroundSessionService,
  auditEmitter: AuditEmitter
) {
  return {
    async saveSession(request: FastifyRequest, reply: FastifyReply) {
      const body = SaveSessionSchema.parse(request.body);
      const tenantId = request.tenantId;
      const userId = request.headers["x-authz-user-id"] as string || "";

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

    async loadSession(request: FastifyRequest, reply: FastifyReply) {
      const { sessionId } = SessionIdParamSchema.parse(request.params);

      const session = await sessionService.load(sessionId);
      if (!session) {
        throw notFound(`Playground session '${sessionId}' not found`);
      }

      return reply.send(session);
    },

    async deleteSession(request: FastifyRequest, reply: FastifyReply) {
      const { sessionId } = SessionIdParamSchema.parse(request.params);

      const deleted = await sessionService.delete(sessionId);
      if (!deleted) {
        throw notFound(`Playground session '${sessionId}' not found`);
      }

      return reply.status(204).send();
    },
  };
}
