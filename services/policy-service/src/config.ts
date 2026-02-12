import { z } from "zod";

const ConfigSchema = z.object({
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().min(0).max(65535).default(3001),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  SERVICE_NAME: z.string().default("policy-service"),

  DATABASE_URL: z.string().optional(),
  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().int().min(0).max(65535).default(5432),
  DB_USER: z.string().default("authz"),
  DB_PASSWORD: z.string().default("authz"),
  DB_NAME: z.string().default("authz"),
  DB_SSL: z.string().default("false"),

  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.coerce.number().int().min(0).max(65535).default(6379),
  REDIS_PASSWORD: z.string().optional(),

  AUDIT_SERVICE_URL: z.string().default("http://audit-service:3003"),
  AUTHZ_ENGINE_URL: z.string().default("http://authorization-engine:50052"),
  COMPLIANCE_SERVICE_URL: z.string().default("http://compliance-service:3005")
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return ConfigSchema.parse(env);
}
