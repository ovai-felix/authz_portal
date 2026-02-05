import { FastifyInstance } from "fastify";
import Redis from "ioredis";
import { AuditEmitter } from "../services/audit-emitter";
import { PlaygroundSessionService } from "../services/playground-session.service";
import { createPlaygroundHandlers } from "../handlers/playground.handler";

export async function registerPlaygroundRoutes(
  app: FastifyInstance,
  opts: { redis: Redis; auditEmitter: AuditEmitter }
): Promise<void> {
  const sessionService = new PlaygroundSessionService(opts.redis);
  const handlers = createPlaygroundHandlers(sessionService, opts.auditEmitter);

  app.post("/authz/v2/playground/sessions", handlers.saveSession);
  app.get("/authz/v2/playground/sessions/:sessionId", handlers.loadSession);
  app.delete("/authz/v2/playground/sessions/:sessionId", handlers.deleteSession);
}
