"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const common_middleware_1 = require("@idme/common-middleware");
const policies_1 = require("./policies");
function createMockRepo() {
    return {
        create: jest.fn(),
        findById: jest.fn(),
        findByName: jest.fn(),
        updateVersion: jest.fn(),
        publishVersion: jest.fn()
    };
}
const TENANT_ID = "550e8400-e29b-41d4-a716-446655440000";
const HEADERS = { "x-authz-tenant-id": TENANT_ID };
async function buildTestApp(repo) {
    const app = (0, fastify_1.default)({ logger: false });
    await app.register(common_middleware_1.errorHandlerPlugin);
    await app.register(common_middleware_1.requestContextPlugin);
    await app.register(common_middleware_1.tenantContextPlugin);
    const auditEmitter = { emit: jest.fn().mockResolvedValue(undefined) };
    await app.register(policies_1.registerPolicyRoutes, { repo, auditEmitter });
    return app;
}
describe("policy routes", () => {
    let repo;
    beforeEach(() => {
        repo = createMockRepo();
    });
    describe("POST /authz/v2/policies", () => {
        it("returns 201 on success", async () => {
            repo.findByName.mockResolvedValue(null);
            repo.create.mockResolvedValue({
                id: "policy-uuid",
                tenant_id: TENANT_ID,
                type: "access",
                name: "test",
                status: "draft",
                hash: "abc",
                current_version: 1,
                created_by: "11111111-1111-1111-1111-111111111111",
                created_at: new Date(),
                updated_at: new Date(),
                current_version_detail: null
            });
            const app = await buildTestApp(repo);
            const res = await app.inject({
                method: "POST",
                url: "/authz/v2/policies",
                headers: { ...HEADERS, "content-type": "application/json" },
                payload: {
                    name: "test",
                    type: "access",
                    definition_yaml: "rules: []",
                    created_by: "11111111-1111-1111-1111-111111111111"
                }
            });
            expect(res.statusCode).toBe(201);
            const body = JSON.parse(res.body);
            expect(body.id).toBe("pol_policy-uuid");
        });
        it("returns 400 when tenant header missing", async () => {
            const app = await buildTestApp(repo);
            const res = await app.inject({
                method: "POST",
                url: "/authz/v2/policies",
                headers: { "content-type": "application/json" },
                payload: { name: "test", type: "access", definition_yaml: "rules: []", created_by: "11111111-1111-1111-1111-111111111111" }
            });
            expect(res.statusCode).toBe(400);
        });
        it("returns 400 on invalid body", async () => {
            const app = await buildTestApp(repo);
            const res = await app.inject({
                method: "POST",
                url: "/authz/v2/policies",
                headers: { ...HEADERS, "content-type": "application/json" },
                payload: { name: "" }
            });
            expect(res.statusCode).toBe(400);
        });
    });
    describe("GET /authz/v2/policies/:policyId", () => {
        it("returns 404 when not found", async () => {
            repo.findById.mockResolvedValue(null);
            const app = await buildTestApp(repo);
            const res = await app.inject({
                method: "GET",
                url: "/authz/v2/policies/pol_nonexistent",
                headers: HEADERS
            });
            expect(res.statusCode).toBe(404);
        });
    });
});
