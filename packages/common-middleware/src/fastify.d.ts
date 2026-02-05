import "fastify";
import { AuthUser } from "./jwt-auth";

declare module "fastify" {
  interface FastifyRequest {
    tenantId: string;
    requestId: string;
    user: AuthUser | null;
  }
}
