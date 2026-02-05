import { buildPoolConfig, loadConfigFromEnv, normalizeDatabaseConfig } from "./index";

describe("normalizeDatabaseConfig", () => {
  it("requires connection string or host and database", () => {
    expect(() => normalizeDatabaseConfig({})).toThrow(
      /connectionString or host and database must be provided/
    );
  });

  it("populates defaults when not provided", () => {
    const config = normalizeDatabaseConfig({
      connectionString: "postgres://user:pass@localhost:5432/app"
    });

    expect(config.connectionString).toBe("postgres://user:pass@localhost:5432/app");
    expect(config.max).toBe(10);
    expect(config.idleTimeoutMillis).toBe(30000);
  });
});

describe("buildPoolConfig", () => {
  it("builds pool config using connection string", () => {
    const poolConfig = buildPoolConfig({ connectionString: "postgres://localhost/test" });

    expect(poolConfig.connectionString).toBe("postgres://localhost/test");
  });

  it("builds pool config using discrete values", () => {
    const poolConfig = buildPoolConfig({
      host: "localhost",
      port: 5432,
      user: "svc",
      password: "secret",
      database: "authz"
    });

    expect(poolConfig.host).toBe("localhost");
    expect(poolConfig.port).toBe(5432);
    expect(poolConfig.database).toBe("authz");
  });
});

describe("loadConfigFromEnv", () => {
  it("parses environment variables", () => {
    const env = {
      DATABASE_URL: "postgres://localhost/app",
      DB_MAX_CONNECTIONS: "25",
      DB_IDLE_TIMEOUT_MS: "120000"
    } as NodeJS.ProcessEnv;

    const config = loadConfigFromEnv(env);

    expect(config.connectionString).toBe("postgres://localhost/app");
    expect(config.max).toBe(25);
    expect(config.idleTimeoutMillis).toBe(120000);
  });
});