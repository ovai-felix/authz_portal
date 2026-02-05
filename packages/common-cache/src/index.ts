import Redis, { RedisOptions } from "ioredis";
import { z } from "zod";

const CacheConfigSchema = z.object({
  host: z.string().default("127.0.0.1"),
  port: z.coerce.number().int().min(0).max(65535).default(6379),
  username: z.string().optional(),
  password: z.string().optional(),
  tls: z.boolean().default(false),
  db: z.coerce.number().int().min(0).default(0),
  keyPrefix: z.string().optional()
});

export type CacheConfig = z.infer<typeof CacheConfigSchema>;

export function normalizeCacheConfig(input: Partial<CacheConfig>): CacheConfig {
  return CacheConfigSchema.parse(input);
}

export function buildRedisOptions(input: Partial<CacheConfig>): RedisOptions {
  const config = normalizeCacheConfig(input);

  const options: RedisOptions = {
    host: config.host,
    port: config.port,
    db: config.db
  };

  if (config.username) {
    options.username = config.username;
  }

  if (config.password) {
    options.password = config.password;
  }

  if (config.tls) {
    options.tls = {};
  }

  if (config.keyPrefix) {
    options.keyPrefix = config.keyPrefix;
  }

  return options;
}

export function createRedisClient(input: Partial<CacheConfig>): Redis {
  return new Redis(buildRedisOptions(input));
}

export function loadCacheConfigFromEnv(env: NodeJS.ProcessEnv = process.env): Partial<CacheConfig> {
  const config: Partial<CacheConfig> = {};

  if (env.REDIS_HOST) {
    config.host = env.REDIS_HOST;
  }

  if (env.REDIS_PORT) {
    config.port = Number(env.REDIS_PORT);
  }

  if (env.REDIS_USERNAME) {
    config.username = env.REDIS_USERNAME;
  }

  if (env.REDIS_PASSWORD) {
    config.password = env.REDIS_PASSWORD;
  }

  if (env.REDIS_DB) {
    config.db = Number(env.REDIS_DB);
  }

  if (env.REDIS_TLS) {
    config.tls = env.REDIS_TLS === "true";
  }

  if (env.REDIS_KEY_PREFIX) {
    config.keyPrefix = env.REDIS_KEY_PREFIX;
  }

  return config;
}