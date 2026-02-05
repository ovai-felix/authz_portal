import fp from "fastify-plugin";
import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { randomUUID } from "crypto";

const REQUEST_ID_HEADER = "x-request-id";

export const requestContextPlugin = fp(
  async function requestContext(app: FastifyInstance) {
    app.addHook("onRequest", async (request: FastifyRequest, _reply: FastifyReply) => {
      const headerValue = request.headers[REQUEST_ID_HEADER];
      const requestId = typeof headerValue === "string" && headerValue.trim()
        ? headerValue.trim()
        : randomUUID();

      request.requestId = requestId;
      request.log = request.log.child({ requestId });
    });

    app.addHook("onSend", async (request: FastifyRequest, reply: FastifyReply) => {
      if (request.requestId) {
        reply.header(REQUEST_ID_HEADER, request.requestId);
      }
    });
  },
  { name: "request-context", fastify: "4.x" }
);
