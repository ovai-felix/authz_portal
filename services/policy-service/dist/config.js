"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
const zod_1 = require("zod");
const ConfigSchema = zod_1.z.object({
    HOST: zod_1.z.string().default("0.0.0.0"),
    PORT: zod_1.z.coerce.number().int().min(0).max(65535).default(3001),
    LOG_LEVEL: zod_1.z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    SERVICE_NAME: zod_1.z.string().default("policy-service"),
    DATABASE_URL: zod_1.z.string().optional(),
    DB_HOST: zod_1.z.string().default("localhost"),
    DB_PORT: zod_1.z.coerce.number().int().min(0).max(65535).default(5432),
    DB_USER: zod_1.z.string().default("authz"),
    DB_PASSWORD: zod_1.z.string().default("authz"),
    DB_NAME: zod_1.z.string().default("authz"),
    DB_SSL: zod_1.z.string().default("false"),
    REDIS_HOST: zod_1.z.string().default("localhost"),
    REDIS_PORT: zod_1.z.coerce.number().int().min(0).max(65535).default(6379),
    REDIS_PASSWORD: zod_1.z.string().optional(),
    AUDIT_SERVICE_URL: zod_1.z.string().default("http://audit-service:3003"),
    AUTHZ_ENGINE_URL: zod_1.z.string().default("http://authorization-engine:50052")
});
function loadConfig(env = process.env) {
    return ConfigSchema.parse(env);
}
