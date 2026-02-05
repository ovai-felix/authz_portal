import { buildServer } from "../server";
import { loadConfig } from "../config";

const config = loadConfig({
  HOST: "127.0.0.1",
  PORT: "0",
  LOG_LEVEL: "silent",
  SERVICE_NAME: "policy-service"
});

describe("health route", () => {
  it("returns ok status", async () => {
    const app = await buildServer(config);

    const response = await app.inject({
      method: "GET",
      url: "/health"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });
});
