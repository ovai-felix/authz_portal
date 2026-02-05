import { Pool, PoolConfig } from "pg";
import { z } from "zod";

const DatabaseConfigSchema = z
  .object({
    connectionString: z.string().min(1).optional(),
    host: z.string().optional(),
    port: z.coerce.number().int().min(0).max(65535).optional(),
    user: z.string().optional(),
    password: z.string().optional(),
    database: z.string().optional(),
    ssl: z.boolean().optional(),
    max: z.coerce.number().int().min(1).default(10),
    idleTimeoutMillis: z.coerce.number().int().min(0).default(30000)
  })
  .superRefine((value, ctx) => {
    if (!value.connectionString && (!value.host || !value.database)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "connectionString or host and database must be provided"
      });
    }
  });

export type DatabaseConfig = z.infer<typeof DatabaseConfigSchema>;

export function normalizeDatabaseConfig(input: Partial<DatabaseConfig>): DatabaseConfig {
  return DatabaseConfigSchema.parse(input);
}

export function buildPoolConfig(input: Partial<DatabaseConfig>): PoolConfig {
  const config = normalizeDatabaseConfig(input);

  const baseConfig: PoolConfig = {
    max: config.max,
    idleTimeoutMillis: config.idleTimeoutMillis
  };

  if (config.ssl) {
    baseConfig.ssl = { rejectUnauthorized: false };
  }

  if (config.connectionString) {
    baseConfig.connectionString = config.connectionString;
    return baseConfig;
  }

  baseConfig.host = config.host;
  baseConfig.port = config.port;
  baseConfig.user = config.user;
  baseConfig.password = config.password;
  baseConfig.database = config.database;

  return baseConfig;
}

export function createPool(input: Partial<DatabaseConfig>): Pool {
  const pool = new Pool(buildPoolConfig(input));
  return pool;
}

export function loadConfigFromEnv(env: NodeJS.ProcessEnv = process.env): Partial<DatabaseConfig> {
  const config: Partial<DatabaseConfig> = {};

  if (env.DATABASE_URL) {
    config.connectionString = env.DATABASE_URL;
  }

  if (env.DB_HOST) {
    config.host = env.DB_HOST;
  }

  if (env.DB_PORT) {
    config.port = Number(env.DB_PORT);
  }

  if (env.DB_USER) {
    config.user = env.DB_USER;
  }

  if (env.DB_PASSWORD) {
    config.password = env.DB_PASSWORD;
  }

  if (env.DB_NAME) {
    config.database = env.DB_NAME;
  }

  if (env.DB_MAX_CONNECTIONS) {
    config.max = Number(env.DB_MAX_CONNECTIONS);
  }

  if (env.DB_IDLE_TIMEOUT_MS) {
    config.idleTimeoutMillis = Number(env.DB_IDLE_TIMEOUT_MS);
  }

  if (env.DB_SSL) {
    config.ssl = env.DB_SSL === "true";
  }

  return config;
}