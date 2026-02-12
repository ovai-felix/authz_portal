import { AuthzClient } from "./client";
import type { AuthzClientOptions } from "./types";

/**
 * Fastify plugin that registers an AuthzClient instance on the Fastify instance
 * and provides a `request.can()` decorator.
 *
 * ```ts
 * import Fastify from "fastify";
 * import { authzFastifyPlugin } from "@idme/authz-sdk";
 *
 * const app = Fastify();
 * app.register(authzFastifyPlugin, {
 *   apiUrl: "http://localhost:8000",
 *   tenantId: "...",
 * });
 *
 * app.get("/documents/:id", async (request, reply) => {
 *   const allowed = await request.can("documents", "read");
 *   if (!allowed) return reply.code(403).send({ error: "Forbidden" });
 *   return { ok: true };
 * });
 * ```
 */
export async function authzFastifyPlugin(
  fastify: any,
  opts: AuthzClientOptions & {
    /** How to extract subject ID from the request (defaults to request.user?.id) */
    getSubjectId?: (request: any) => string | undefined;
  }
) {
  const client = new AuthzClient(opts);
  const getSubjectId = opts.getSubjectId ?? ((req: any) => req.user?.id);

  fastify.decorate("authzClient", client);

  fastify.decorateRequest("can", null);
  fastify.addHook("onRequest", async (request: any) => {
    request.can = async (
      resource: string,
      action: string,
      context?: Record<string, string>
    ): Promise<boolean> => {
      const subjectId = getSubjectId(request);
      if (!subjectId) return false;
      return client.can(subjectId, resource, action, context);
    };
  });
}
