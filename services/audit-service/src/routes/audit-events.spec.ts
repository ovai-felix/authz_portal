import Fastify from "fastify";
import { errorHandlerPlugin, requestContextPlugin, tenantContextPlugin } from "@idme/common-middleware";
import { registerAuditEventRoutes } from "./audit-events";
import { registerInternalRoutes } from "./internal";
import { AuditRepository } from "../repositories/audit.repository";

const TENANT_ID = "550e8400-e29b-41d4-a716-446655440000";
const HEADERS = { "x-authz-tenant-id": TENANT_ID };

function createMockRepo(): jest.Mocked<AuditRepository> {
  return {
    insert: jest.fn(),
    query: jest.fn()
  } as unknown as jest.Mocked<AuditRepository>;
}

async function buildTestApp(repo: jest.Mocked<AuditRepository>) {
  const app = Fastify({ logger: false });
  await app.register(errorHandlerPlugin);
  await app.register(requestContextPlugin);
  await app.register(tenantContextPlugin);

  await app.register(registerAuditEventRoutes, { repo });
  await app.register(registerInternalRoutes, { repo });
  return app;
}

describe("audit routes", () => {
  let repo: jest.Mocked<AuditRepository>;

  beforeEach(() => {
    repo = createMockRepo();
  });

  describe("GET /authz/v2/audit/events", () => {
    it("returns paginated audit events", async () => {
      repo.query.mockResolvedValue({
        data: [
          {
            id: "e1", tenant_id: TENANT_ID, entity_type: "policy",
            entity_id: "pol-1", event_type: "policy.created",
            payload: {}, hash: "abc", prev_hash: null, created_at: new Date()
          }
        ],
        has_more: false
      });

      const app = await buildTestApp(repo);
      const res = await app.inject({
        method: "GET",
        url: "/authz/v2/audit/events",
        headers: HEADERS
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].id).toBe("aud_e1");
    });

    it("returns 400 without tenant header", async () => {
      const app = await buildTestApp(repo);
      const res = await app.inject({
        method: "GET",
        url: "/authz/v2/audit/events"
      });

      expect(res.statusCode).toBe(400);
    });
  });

  describe("POST /internal/audit/events", () => {
    it("ingests an audit event", async () => {
      repo.insert.mockResolvedValue({
        id: "e1", tenant_id: TENANT_ID, entity_type: "policy",
        entity_id: "pol-1", event_type: "policy.created",
        payload: { name: "test" }, hash: "abc", prev_hash: null,
        created_at: new Date()
      });

      const app = await buildTestApp(repo);
      const res = await app.inject({
        method: "POST",
        url: "/internal/audit/events",
        headers: { ...HEADERS, "content-type": "application/json" },
        payload: {
          tenant_id: TENANT_ID,
          entity_type: "policy",
          entity_id: "pol-1",
          event_type: "policy.created",
          payload: { name: "test" }
        }
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.hash).toBe("abc");
    });
  });
});
