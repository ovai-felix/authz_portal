import Fastify from "fastify";
import { errorHandlerPlugin } from "./errors";
import { tenantContextPlugin } from "./tenant-context";

async function buildApp() {
  const app = Fastify({ logger: false });
  await app.register(errorHandlerPlugin);
  await app.register(tenantContextPlugin);
  app.get("/test", async (request) => ({
    tenantId: request.tenantId
  }));
  app.get("/health", async () => ({ status: "ok" }));
  return app;
}

describe("tenantContextPlugin", () => {
  it("extracts tenant ID from header", async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: "GET",
      url: "/test",
      headers: { "x-authz-tenant-id": "550e8400-e29b-41d4-a716-446655440000" }
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.tenantId).toBe("550e8400-e29b-41d4-a716-446655440000");
  });

  it("returns 400 when tenant header is missing", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/test" });
    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.body);
    expect(body.detail).toContain("x-authz-tenant-id");
  });

  it("returns 400 when tenant header is empty", async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: "GET",
      url: "/test",
      headers: { "x-authz-tenant-id": "" }
    });
    expect(res.statusCode).toBe(400);
  });

  it("skips /health endpoint", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.status).toBe("ok");
  });
});
