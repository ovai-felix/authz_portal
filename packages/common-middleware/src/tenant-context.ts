import fp from "fastify-plugin";
import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { badRequest } from "./errors";

const TENANT_HEADER = "x-authz-tenant-id";
const SKIP_PATHS = ["/health"];

export const tenantContextPlugin = fp(
  async function tenantContext(app: FastifyInstance) {
    app.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
      if (SKIP_PATHS.includes(request.url.split("?")[0])) {
        return;
      }

      const tenantId = request.headers[TENANT_HEADER];
      if (!tenantId || typeof tenantId !== "string" || tenantId.trim() === "") {
        const problem = badRequest(`Missing required header: ${TENANT_HEADER}`);
        return reply
          .status(problem.status)
          .header("content-type", "application/problem+json")
          .send(problem.toJSON());
      }

      request.tenantId = tenantId.trim();
    });
  },
  { name: "tenant-context", fastify: "4.x", dependencies: ["error-handler"] }
);
