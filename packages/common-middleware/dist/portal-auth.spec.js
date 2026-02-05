"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const errors_1 = require("./errors");
const jwt_auth_1 = require("./jwt-auth");
const portal_auth_1 = require("./portal-auth");
function buildJwt(payload) {
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
    return `${header}.${body}.unsigned`;
}
function makeUser(roles) {
    return {
        userId: "user-1",
        email: "test@id.me",
        tenantId: "tenant-1",
        portalRoles: roles,
        claims: { sub: "user-1", portal_roles: roles },
    };
}
describe("expandRoles", () => {
    it("returns the role itself", () => {
        const roles = (0, portal_auth_1.expandRoles)(["Portal:Viewer"]);
        expect(roles.has("Portal:Viewer")).toBe(true);
        expect(roles.size).toBe(1);
    });
    it("expands Owner to include all roles", () => {
        const roles = (0, portal_auth_1.expandRoles)(["Portal:Owner"]);
        for (const role of portal_auth_1.PORTAL_ROLES) {
            expect(roles.has(role)).toBe(true);
        }
    });
    it("expands Admin to include Approver, Developer, Viewer", () => {
        const roles = (0, portal_auth_1.expandRoles)(["Portal:Admin"]);
        expect(roles.has("Portal:Admin")).toBe(true);
        expect(roles.has("Portal:Approver")).toBe(true);
        expect(roles.has("Portal:Developer")).toBe(true);
        expect(roles.has("Portal:Viewer")).toBe(true);
        expect(roles.has("Portal:Owner")).toBe(false);
        expect(roles.has("Portal:Auditor")).toBe(false);
        expect(roles.has("Portal:Support")).toBe(false);
    });
    it("expands Auditor to include Viewer", () => {
        const roles = (0, portal_auth_1.expandRoles)(["Portal:Auditor"]);
        expect(roles.has("Portal:Auditor")).toBe(true);
        expect(roles.has("Portal:Viewer")).toBe(true);
        expect(roles.size).toBe(2);
    });
    it("handles unknown roles without error", () => {
        const roles = (0, portal_auth_1.expandRoles)(["Custom:Role"]);
        expect(roles.has("Custom:Role")).toBe(true);
        expect(roles.size).toBe(1);
    });
    it("deduplicates when multiple roles overlap", () => {
        const roles = (0, portal_auth_1.expandRoles)(["Portal:Admin", "Portal:Auditor"]);
        expect(roles.has("Portal:Viewer")).toBe(true);
        // Admin includes: Approver, Developer, Viewer
        // Auditor includes: Viewer
        // Total unique: Admin, Auditor, Approver, Developer, Viewer
        expect(roles.size).toBe(5);
    });
});
describe("hasPortalRole", () => {
    it("returns true for direct role match", () => {
        const user = makeUser(["Portal:Viewer"]);
        expect((0, portal_auth_1.hasPortalRole)(user, ["Portal:Viewer"])).toBe(true);
    });
    it("returns true for inherited role via Owner", () => {
        const user = makeUser(["Portal:Owner"]);
        expect((0, portal_auth_1.hasPortalRole)(user, ["Portal:Admin"])).toBe(true);
        expect((0, portal_auth_1.hasPortalRole)(user, ["Portal:Viewer"])).toBe(true);
    });
    it("returns false when role is not held", () => {
        const user = makeUser(["Portal:Viewer"]);
        expect((0, portal_auth_1.hasPortalRole)(user, ["Portal:Admin"])).toBe(false);
    });
    it("matches any of multiple required roles", () => {
        const user = makeUser(["Portal:Auditor"]);
        expect((0, portal_auth_1.hasPortalRole)(user, ["Portal:Admin", "Portal:Auditor"])).toBe(true);
    });
    it("returns false for empty portal roles", () => {
        const user = makeUser([]);
        expect((0, portal_auth_1.hasPortalRole)(user, ["Portal:Viewer"])).toBe(false);
    });
});
describe("requirePortalRole (integration)", () => {
    let app;
    beforeAll(async () => {
        app = (0, fastify_1.default)({ logger: false });
        await app.register(errors_1.errorHandlerPlugin);
        await app.register(jwt_auth_1.jwtAuthPlugin, { mode: "stub", skipPaths: ["/health"] });
        app.get("/admin", { preHandler: (0, portal_auth_1.requirePortalRole)("Portal:Admin") }, async () => ({
            data: "admin-only",
        }));
        app.get("/viewer", { preHandler: (0, portal_auth_1.requirePortalRole)("Portal:Viewer") }, async () => ({
            data: "viewer-ok",
        }));
        app.get("/multi", { preHandler: (0, portal_auth_1.requirePortalRole)("Portal:Admin", "Portal:Auditor") }, async () => ({ data: "multi-ok" }));
        await app.ready();
    });
    afterAll(async () => {
        await app.close();
    });
    it("returns 401 without authentication", async () => {
        const res = await app.inject({ method: "GET", url: "/admin" });
        expect(res.statusCode).toBe(401);
    });
    it("returns 403 when user lacks the required role", async () => {
        const token = buildJwt({
            sub: "user-1",
            portal_roles: ["Portal:Viewer"],
            exp: Math.floor(Date.now() / 1000) + 3600,
        });
        const res = await app.inject({
            method: "GET",
            url: "/admin",
            headers: { authorization: `Bearer ${token}` },
        });
        expect(res.statusCode).toBe(403);
        const body = JSON.parse(res.body);
        expect(body.detail).toContain("Portal:Admin");
    });
    it("allows access when user has the exact role", async () => {
        const token = buildJwt({
            sub: "user-1",
            portal_roles: ["Portal:Admin"],
            exp: Math.floor(Date.now() / 1000) + 3600,
        });
        const res = await app.inject({
            method: "GET",
            url: "/admin",
            headers: { authorization: `Bearer ${token}` },
        });
        expect(res.statusCode).toBe(200);
        expect(JSON.parse(res.body).data).toBe("admin-only");
    });
    it("allows access via role hierarchy (Owner includes Admin)", async () => {
        const token = buildJwt({
            sub: "user-1",
            portal_roles: ["Portal:Owner"],
            exp: Math.floor(Date.now() / 1000) + 3600,
        });
        const res = await app.inject({
            method: "GET",
            url: "/admin",
            headers: { authorization: `Bearer ${token}` },
        });
        expect(res.statusCode).toBe(200);
    });
    it("allows Admin to access Viewer-protected routes (Admin includes Viewer)", async () => {
        const token = buildJwt({
            sub: "user-1",
            portal_roles: ["Portal:Admin"],
            exp: Math.floor(Date.now() / 1000) + 3600,
        });
        const res = await app.inject({
            method: "GET",
            url: "/viewer",
            headers: { authorization: `Bearer ${token}` },
        });
        expect(res.statusCode).toBe(200);
    });
    it("allows access when user has one of multiple required roles", async () => {
        const token = buildJwt({
            sub: "user-1",
            portal_roles: ["Portal:Auditor"],
            exp: Math.floor(Date.now() / 1000) + 3600,
        });
        const res = await app.inject({
            method: "GET",
            url: "/multi",
            headers: { authorization: `Bearer ${token}` },
        });
        expect(res.statusCode).toBe(200);
    });
    it("rejects when user has none of the required roles", async () => {
        const token = buildJwt({
            sub: "user-1",
            portal_roles: ["Portal:Support"],
            exp: Math.floor(Date.now() / 1000) + 3600,
        });
        const res = await app.inject({
            method: "GET",
            url: "/multi",
            headers: { authorization: `Bearer ${token}` },
        });
        expect(res.statusCode).toBe(403);
    });
});
