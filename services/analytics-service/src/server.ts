import Fastify, { FastifyInstance } from "fastify";
import { Pool } from "pg";
import Redis from "ioredis";
import { AppConfig } from "./config";
import { registerHealthRoutes } from "./routes/health";
import { registerInternalRoutes } from "./routes/internal";
import { registerDashboardRoutes } from "./routes/dashboards";
import { registerAnomalyRoutes } from "./routes/anomalies";
import { registerMetricsRoutes } from "./routes/metrics";
import { registerObservabilityRoutes } from "./routes/observability";
import { AnalyticsRepository } from "./repositories/analytics.repository";
import { ObservabilityMetricsService } from "./services/observability-metrics.service";
import { AnomalyRepository } from "./repositories/anomaly.repository";
import { MetricsAggregator } from "./services/metrics-aggregator";
import { RollupScheduler } from "./services/rollup-scheduler";
import { AnomalyDetector } from "./detectors/anomaly-detector";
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
  const analyticsRepo = new AnalyticsRepository(pool);
  const anomalyRepo = new AnomalyRepository(pool);
  const metricsAggregator = new MetricsAggregator(pool, analyticsRepo);
  const anomalyDetector = new AnomalyDetector(pool, redis, anomalyRepo);
  const rollupScheduler = new RollupScheduler(pool, analyticsRepo);

  // Start background processes
  rollupScheduler.start();
  anomalyDetector.startBaselineComputation();

  app.addHook("onClose", async () => {
    rollupScheduler.stop();
    anomalyDetector.stop();
  });

  await app.register(registerInternalRoutes, {
    metricsAggregator,
    anomalyDetector
  });
  await app.register(registerDashboardRoutes, { repo: analyticsRepo });
  await app.register(registerAnomalyRoutes, { repo: anomalyRepo });
  await app.register(registerMetricsRoutes, { repo: analyticsRepo });

  // Observability dashboard
  const observabilityService = new ObservabilityMetricsService(pool);
  await app.register(registerObservabilityRoutes, { metricsService: observabilityService });

  return app;
}
