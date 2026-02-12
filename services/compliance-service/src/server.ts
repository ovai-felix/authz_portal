import Fastify, { FastifyInstance } from "fastify";
import { Pool } from "pg";
import Redis from "ioredis";
import { AppConfig } from "./config";
import { registerHealthRoutes } from "./routes/health";
import { registerComplianceRoutes } from "./routes/compliance";
import { registerAutoFixRoutes } from "./routes/auto-fix";
import { registerGovernanceRoutes } from "./routes/governance";
import { registerCatalogRoutes } from "./routes/catalog";
import { registerDomainRoutes } from "./routes/domains";
import { ComplianceRepository } from "./repositories/compliance.repository";
import { GovernanceRepository } from "./repositories/governance.repository";
import { CatalogRepository } from "./repositories/catalog.repository";
import { ConflictDetector } from "./services/conflict-detector.service";
import { ImpactAnalyzer } from "./services/impact-analyzer.service";
import { AuditEmitter } from "./services/audit-emitter";
import { ValidatorRegistry } from "./validators/registry";
import { ScoringEngine } from "./services/scoring-engine";
import { FixRegistry } from "./fixes/registry";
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

  // Business logic
  const repo = new ComplianceRepository(pool);
  const govRepo = new GovernanceRepository(pool);
  const auditEmitter = new AuditEmitter(config.AUDIT_SERVICE_URL);
  const validatorRegistry = new ValidatorRegistry();
  const scoringEngine = new ScoringEngine();
  const fixRegistry = new FixRegistry();

  await app.register(registerComplianceRoutes, {
    repo,
    auditEmitter,
    validatorRegistry,
    scoringEngine
  });
  await app.register(registerAutoFixRoutes, {
    repo,
    auditEmitter,
    fixRegistry,
    validatorRegistry,
    scoringEngine
  });
  await app.register(registerGovernanceRoutes, {
    repo: govRepo,
    complianceRepo: repo,
    auditEmitter
  });

  // Catalog + governance routes
  const catalogRepo = new CatalogRepository(pool);
  const conflictDetector = new ConflictDetector(pool, catalogRepo, config.POLICY_SERVICE_URL);
  const impactAnalyzer = new ImpactAnalyzer(pool, catalogRepo);
  await app.register(registerCatalogRoutes, { catalogRepo, conflictDetector, impactAnalyzer });

  // Domain registry routes
  await app.register(registerDomainRoutes, { pool });

  return app;
}
