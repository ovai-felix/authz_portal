import { buildRedisOptions, loadCacheConfigFromEnv, normalizeCacheConfig } from "./index";

describe("normalizeCacheConfig", () => {
  it("applies defaults", () => {
    const config = normalizeCacheConfig({});

    expect(config.host).toBe("127.0.0.1");
    expect(config.port).toBe(6379);
    expect(config.db).toBe(0);
  });
});

describe("buildRedisOptions", () => {
  it("builds options from provided values", () => {
    const options = buildRedisOptions({
      host: "cache",
      port: 6380,
      db: 2,
      username: "svc",
      password: "secret",
      tls: true,
      keyPrefix: "tenant:"
    });

    expect(options.host).toBe("cache");
    expect(options.port).toBe(6380);
    expect(options.db).toBe(2);
    expect(options.username).toBe("svc");
    expect(options.password).toBe("secret");
    expect(options.tls).toEqual({});
    expect(options.keyPrefix).toBe("tenant:");
  });
});

describe("loadCacheConfigFromEnv", () => {
  it("parses environment variables", () => {
    const env = {
      REDIS_HOST: "cache",
      REDIS_PORT: "6390",
      REDIS_DB: "3",
      REDIS_TLS: "true"
    } as NodeJS.ProcessEnv;

    const config = loadCacheConfigFromEnv(env);

    expect(config.host).toBe("cache");
    expect(config.port).toBe(6390);
    expect(config.db).toBe(3);
    expect(config.tls).toBe(true);
  });
});