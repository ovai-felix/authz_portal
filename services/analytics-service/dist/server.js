"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildServer = buildServer;
const fastify_1 = __importDefault(require("fastify"));
const pg_1 = require("pg");
const ioredis_1 = __importDefault(require("ioredis"));
const health_1 = require("./routes/health");
const internal_1 = require("./routes/internal");
const dashboards_1 = require("./routes/dashboards");
const anomalies_1 = require("./routes/anomalies");
const metrics_1 = require("./routes/metrics");
const analytics_repository_1 = require("./repositories/analytics.repository");
const anomaly_repository_1 = require("./repositories/anomaly.repository");
const metrics_aggregator_1 = require("./services/metrics-aggregator");
const rollup_scheduler_1 = require("./services/rollup-scheduler");
const anomaly_detector_1 = require("./detectors/anomaly-detector");
const common_middleware_1 = require("@idme/common-middleware");
async function buildServer(config) {
    const app = (0, fastify_1.default)({
        logger: {
            level: config.LOG_LEVEL
        }
    });
    const pool = new pg_1.Pool({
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
    const redis = new ioredis_1.default({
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
    await app.register(common_middleware_1.errorHandlerPlugin);
    await app.register(common_middleware_1.requestContextPlugin);
    await app.register(common_middleware_1.tenantContextPlugin);
    await app.register(health_1.registerHealthRoutes);
    // Business logic
    const analyticsRepo = new analytics_repository_1.AnalyticsRepository(pool);
    const anomalyRepo = new anomaly_repository_1.AnomalyRepository(pool);
    const metricsAggregator = new metrics_aggregator_1.MetricsAggregator(pool, analyticsRepo);
    const anomalyDetector = new anomaly_detector_1.AnomalyDetector(pool, redis, anomalyRepo);
    const rollupScheduler = new rollup_scheduler_1.RollupScheduler(pool, analyticsRepo);
    // Start background processes
    rollupScheduler.start();
    anomalyDetector.startBaselineComputation();
    app.addHook("onClose", async () => {
        rollupScheduler.stop();
        anomalyDetector.stop();
    });
    await app.register(internal_1.registerInternalRoutes, {
        metricsAggregator,
        anomalyDetector
    });
    await app.register(dashboards_1.registerDashboardRoutes, { repo: analyticsRepo });
    await app.register(anomalies_1.registerAnomalyRoutes, { repo: anomalyRepo });
    await app.register(metrics_1.registerMetricsRoutes, { repo: analyticsRepo });
    return app;
}
