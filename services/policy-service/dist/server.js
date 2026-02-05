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
const policies_1 = require("./routes/policies");
const abac_1 = require("./routes/abac");
const simulation_1 = require("./routes/simulation");
const versions_1 = require("./routes/versions");
const playground_1 = require("./routes/playground");
const policy_repository_1 = require("./repositories/policy.repository");
const abac_repository_1 = require("./repositories/abac.repository");
const audit_emitter_1 = require("./services/audit-emitter");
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
    // Business logic routes
    const repo = new policy_repository_1.PolicyRepository(pool);
    const abacRepo = new abac_repository_1.ABACRepository(pool);
    const auditEmitter = new audit_emitter_1.AuditEmitter(config.AUDIT_SERVICE_URL);
    await app.register(policies_1.registerPolicyRoutes, { repo, auditEmitter });
    await app.register(abac_1.registerABACRoutes, { repo: abacRepo, auditEmitter });
    await app.register(simulation_1.registerSimulationRoutes, { repo, auditEmitter, config });
    await app.register(versions_1.registerVersionRoutes, { repo, auditEmitter });
    await app.register(playground_1.registerPlaygroundRoutes, { redis, auditEmitter });
    return app;
}
