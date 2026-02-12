import Fastify from "fastify";
import { errorHandlerPlugin, requestContextPlugin, tenantContextPlugin } from "@idme/common-middleware";
import { registerPolicyRoutes } from "./policies";
import { PolicyRepository } from "../repositories/policy.repository";
import { AuditEmitter } from "../services/audit-emitter";

function createMockRepo(): jest.Mocked<PolicyRepository> {
  return {
    create: jest.fn(),
    findById: jest.fn(),
    findByName: jest.fn(),
    updateVersion: jest.fn(),
    publishVersion: jest.fn()
  } as unknown as jest.Mocked<PolicyRepository>;
}

const TENANT_ID = "550e8400-e29b-41d4-a716-446655440000";
const HEADERS = { "x-authz-tenant-id": TENANT_ID };

async function buildTestApp(repo: jest.Mocked<PolicyRepository>) {
  const app = Fastify({ logger: false });
  await app.register(errorHandlerPlugin);
  await app.register(requestContextPlugin);
  await app.register(tenantContextPlugin);

  const auditEmitter = { emit: jest.fn().mockResolvedValue(undefined) } as unknown as AuditEmitter;
  await app.register(registerPolicyRoutes, { repo, auditEmitter });
  return app;
}

describe("policy routes", () => {
  let repo: jest.Mocked<PolicyRepository>;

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
        urn: null,
        domain: null,
        deprecated_at: null,
        deprecated_by: null,
        replacement_policy_id: null,
        tags: [],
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
