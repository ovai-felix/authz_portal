import Fastify, { FastifyInstance } from "fastify";
import { Pool } from "pg";
import Redis from "ioredis";
import { AppConfig } from "./config";
import { registerHealthRoutes } from "./routes/health";
import { registerPolicyRoutes } from "./routes/policies";
import { registerABACRoutes } from "./routes/abac";
import { registerSimulationRoutes } from "./routes/simulation";
import { registerVersionRoutes } from "./routes/versions";
import { registerPlaygroundRoutes } from "./routes/playground";
import { PolicyRepository } from "./repositories/policy.repository";
import { ABACRepository } from "./repositories/abac.repository";
import { AuditEmitter } from "./services/audit-emitter";
import { errorHandlerPlugin, requestContextPlugin, tenantContextPlugin } from "@idme/common-middleware";

export async function buildServer(config: AppConfig): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL
    }
  });

  const pool = new Pool({
    connectionString: config.DATABASE_URL,
    host: config.DATABASE_URL ? undefined : config.DB_HOST,
    port: config.DATABASE_URL ? undefined : config.DB_PORT,
    user: config.DATABASE_URL ? undefined : config.DB_USER,
    password: config.DATABASE_URL ? undefined : config.DB_PASSWORD,
    database: config.DATABASE_URL ? undefined : config.DB_NAME,
    ssl: config.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000
  });

  const redis = new Redis({
    host: config.REDIS_HOST,
    port: config.REDIS_PORT,
    password: config.REDIS_PASSWORD,
    lazyConnect: true
  });

  app.decorate("config", config);
  app.decorate("db", pool);
  app.decorate("redis", redis);

  app.addHook("onClose", async () => {
    await pool.end();
    redis.disconnect();
  });

  // Register middleware plugins
  await app.register(errorHandlerPlugin);
  await app.register(requestContextPlugin);
  await app.register(tenantContextPlugin);

  await app.register(registerHealthRoutes);

  // Business logic routes
  const repo = new PolicyRepository(pool);
  const abacRepo = new ABACRepository(pool);
  const auditEmitter = new AuditEmitter(config.AUDIT_SERVICE_URL);

  await app.register(registerPolicyRoutes, { repo, auditEmitter });
  await app.register(registerABACRoutes, { repo: abacRepo, auditEmitter });
  await app.register(registerSimulationRoutes, { repo, auditEmitter, config });
  await app.register(registerVersionRoutes, { repo, auditEmitter });
  await app.register(registerPlaygroundRoutes, { redis, auditEmitter });

  return app;
}
