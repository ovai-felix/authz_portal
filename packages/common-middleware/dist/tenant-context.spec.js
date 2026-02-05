"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const errors_1 = require("./errors");
const tenant_context_1 = require("./tenant-context");
async function buildApp() {
    const app = (0, fastify_1.default)({ logger: false });
    await app.register(errors_1.errorHandlerPlugin);
    await app.register(tenant_context_1.tenantContextPlugin);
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
