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
import { registerGraphRoutes } from "./routes/graph";
import { registerTemplateRoutes } from "./routes/templates";
import { registerTestRoutes } from "./routes/tests";
import { TestRunner } from "./services/test-runner.service";
import { MigrationService } from "./services/migration.service";
import { PolicyRepository } from "./repositories/policy.repository";
import { ABACRepository } from "./repositories/abac.repository";
import { GraphRepository } from "./repositories/graph.repository";
import { TemplateRepository } from "./repositories/template.repository";
import { GraphEvaluator } from "./services/graph-evaluator.service";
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

  // Graph routes
  const graphRepo = new GraphRepository(pool);
  const graphEvaluator = new GraphEvaluator(pool);
  await app.register(registerGraphRoutes, { graphRepo, graphEvaluator });

  // Template routes
  const templateRepo = new TemplateRepository(pool);
  await app.register(registerTemplateRoutes, { templateRepo });

  // Test routes
  const testRunner = new TestRunner(config.AUTHZ_ENGINE_URL);
  await app.register(registerTestRoutes, { testRunner, policyRepo: repo });

  // Migration endpoint
  const migrationService = new MigrationService(pool, config.COMPLIANCE_SERVICE_URL);
  app.post("/authz/v2/policies/migrate", async (request, reply) => {
    const tenantId = request.tenantId;
    const result = await migrationService.migrateAll(tenantId);
    return reply.send(result);
  });

  return app;
}
