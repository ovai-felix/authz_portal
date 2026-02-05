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
const compliance_1 = require("./routes/compliance");
const auto_fix_1 = require("./routes/auto-fix");
const governance_1 = require("./routes/governance");
const compliance_repository_1 = require("./repositories/compliance.repository");
const governance_repository_1 = require("./repositories/governance.repository");
const audit_emitter_1 = require("./services/audit-emitter");
const registry_1 = require("./validators/registry");
const scoring_engine_1 = require("./services/scoring-engine");
const registry_2 = require("./fixes/registry");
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
    const repo = new compliance_repository_1.ComplianceRepository(pool);
    const govRepo = new governance_repository_1.GovernanceRepository(pool);
    const auditEmitter = new audit_emitter_1.AuditEmitter(config.AUDIT_SERVICE_URL);
    const validatorRegistry = new registry_1.ValidatorRegistry();
    const scoringEngine = new scoring_engine_1.ScoringEngine();
    const fixRegistry = new registry_2.FixRegistry();
    await app.register(compliance_1.registerComplianceRoutes, {
        repo,
        auditEmitter,
        validatorRegistry,
        scoringEngine
    });
    await app.register(auto_fix_1.registerAutoFixRoutes, {
        repo,
        auditEmitter,
        fixRegistry,
        validatorRegistry,
        scoringEngine
    });
    await app.register(governance_1.registerGovernanceRoutes, {
        repo: govRepo,
        complianceRepo: repo,
        auditEmitter
    });
    return app;
}
