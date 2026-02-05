import "fastify";
import { Pool } from "pg";
import Redis from "ioredis";
import { AppConfig } from "./config";

declare module "fastify" {
  interface FastifyRequest {
    tenantId: string;
    requestId: string;
  }

  interface FastifyInstance {
    config: AppConfig;
    db: Pool;
    redis: Redis;
  }
}
