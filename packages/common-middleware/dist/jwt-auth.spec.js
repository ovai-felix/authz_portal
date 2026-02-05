"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const crypto_1 = require("crypto");
const errors_1 = require("./errors");
const jwt_auth_1 = require("./jwt-auth");
function buildJwt(payload, secret) {
    const header = Buffer.from(JSON.stringify({ alg: secret ? "HS256" : "none", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signatureInput = `${header}.${body}`;
    if (secret) {
        const sig = (0, crypto_1.createHmac)("sha256", secret).update(signatureInput).digest("base64url");
        return `${signatureInput}.${sig}`;
    }
    return `${signatureInput}.unsigned`;
}
async function buildApp(options) {
    const app = (0, fastify_1.default)({ logger: false });
    await app.register(errors_1.errorHandlerPlugin);
    await app.register(jwt_auth_1.jwtAuthPlugin, options);
    app.get("/health", async () => ({ status: "ok" }));
    app.get("/protected", async (request) => ({
        userId: request.user?.userId,
        email: request.user?.email,
        tenantId: request.user?.tenantId,
        portalRoles: request.user?.portalRoles,
    }));
    await app.ready();
    return app;
}
describe("jwtAuthPlugin", () => {
    describe("stub mode", () => {
        let app;
        beforeAll(async () => {
            app = await buildApp({ mode: "stub", skipPaths: ["/health"] });
        });
        afterAll(async () => {
            await app.close();
        });
        it("skips auth for health endpoint", async () => {
            const res = await app.inject({ method: "GET", url: "/health" });
            expect(res.statusCode).toBe(200);
        });
        it("returns 401 without Authorization header", async () => {
            const res = await app.inject({ method: "GET", url: "/protected" });
            expect(res.statusCode).toBe(401);
            const body = JSON.parse(res.body);
            expect(body.title).toBe("Unauthorized");
        });
        it("returns 401 for malformed Authorization header", async () => {
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: "Basic abc123" },
            });
            expect(res.statusCode).toBe(401);
        });
        it("decodes stub JWT and populates request.user", async () => {
            const token = buildJwt({
                sub: "user-123",
                email: "test@id.me",
                tenant_id: "tenant-abc",
                portal_roles: ["Portal:Admin", "Portal:Viewer"],
                exp: Math.floor(Date.now() / 1000) + 3600,
            });
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(200);
            const body = JSON.parse(res.body);
            expect(body.userId).toBe("user-123");
            expect(body.email).toBe("test@id.me");
            expect(body.tenantId).toBe("tenant-abc");
            expect(body.portalRoles).toEqual(["Portal:Admin", "Portal:Viewer"]);
        });
        it("returns 401 for expired token", async () => {
            const token = buildJwt({
                sub: "user-123",
                exp: Math.floor(Date.now() / 1000) - 60,
            });
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(401);
            const body = JSON.parse(res.body);
            expect(body.detail).toContain("expired");
        });
        it("handles missing optional fields gracefully", async () => {
            const token = buildJwt({
                sub: "user-456",
                exp: Math.floor(Date.now() / 1000) + 3600,
            });
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(200);
            const body = JSON.parse(res.body);
            expect(body.userId).toBe("user-456");
            expect(body.email).toBe("");
            expect(body.tenantId).toBe("");
            expect(body.portalRoles).toEqual([]);
        });
    });
    describe("verify mode", () => {
        const secret = "test-secret-key-for-hmac-256";
        let app;
        beforeAll(async () => {
            app = await buildApp({ mode: "verify", secret, skipPaths: ["/health"] });
        });
        afterAll(async () => {
            await app.close();
        });
        it("accepts a validly signed JWT", async () => {
            const token = buildJwt({
                sub: "user-789",
                email: "verified@id.me",
                tenant_id: "tenant-xyz",
                portal_roles: ["Portal:Owner"],
                exp: Math.floor(Date.now() / 1000) + 3600,
            }, secret);
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(200);
            const body = JSON.parse(res.body);
            expect(body.userId).toBe("user-789");
            expect(body.portalRoles).toEqual(["Portal:Owner"]);
        });
        it("rejects a JWT signed with wrong secret", async () => {
            const token = buildJwt({
                sub: "user-789",
                exp: Math.floor(Date.now() / 1000) + 3600,
            }, "wrong-secret");
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(401);
            const body = JSON.parse(res.body);
            expect(body.detail).toContain("signature");
        });
        it("rejects an unsigned JWT in verify mode", async () => {
            const token = buildJwt({
                sub: "user-789",
                exp: Math.floor(Date.now() / 1000) + 3600,
            });
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(401);
        });
    });
    describe("verify mode with issuer/audience validation", () => {
        const secret = "validation-secret";
        let app;
        beforeAll(async () => {
            app = await buildApp({
                mode: "verify",
                secret,
                issuer: "https://idp.id.me",
                audience: "authz-portal",
                skipPaths: ["/health"],
            });
        });
        afterAll(async () => {
            await app.close();
        });
        it("accepts token with correct issuer and audience", async () => {
            const token = buildJwt({
                sub: "user-100",
                iss: "https://idp.id.me",
                aud: "authz-portal",
                exp: Math.floor(Date.now() / 1000) + 3600,
            }, secret);
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(200);
        });
        it("rejects token with wrong issuer", async () => {
            const token = buildJwt({
                sub: "user-100",
                iss: "https://evil.com",
                aud: "authz-portal",
                exp: Math.floor(Date.now() / 1000) + 3600,
            }, secret);
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(401);
            const body = JSON.parse(res.body);
            expect(body.detail).toContain("issuer");
        });
        it("rejects token with wrong audience", async () => {
            const token = buildJwt({
                sub: "user-100",
                iss: "https://idp.id.me",
                aud: "wrong-audience",
                exp: Math.floor(Date.now() / 1000) + 3600,
            }, secret);
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: { authorization: `Bearer ${token}` },
            });
            expect(res.statusCode).toBe(401);
            const body = JSON.parse(res.body);
            expect(body.detail).toContain("audience");
        });
    });
    describe("gateway mode", () => {
        let app;
        beforeAll(async () => {
            app = await buildApp({ mode: "gateway", skipPaths: ["/health"] });
        });
        afterAll(async () => {
            await app.close();
        });
        it("populates user from gateway headers", async () => {
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: {
                    "x-authz-user-id": "user-gw-1",
                    "x-authz-user-email": "gw@id.me",
                    "x-authz-tenant-id": "tenant-gw",
                    "x-authz-portal-roles": "Portal:Admin,Portal:Viewer",
                },
            });
            expect(res.statusCode).toBe(200);
            const body = JSON.parse(res.body);
            expect(body.userId).toBe("user-gw-1");
            expect(body.email).toBe("gw@id.me");
            expect(body.tenantId).toBe("tenant-gw");
            expect(body.portalRoles).toEqual(["Portal:Admin", "Portal:Viewer"]);
        });
        it("returns 401 when user-id header is missing", async () => {
            const res = await app.inject({
                method: "GET",
                url: "/protected",
                headers: {
                    "x-authz-tenant-id": "tenant-gw",
                },
            });
            expect(res.statusCode).toBe(401);
        });
    });
});
