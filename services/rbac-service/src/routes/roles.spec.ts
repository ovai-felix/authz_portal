import Fastify from "fastify";
import { errorHandlerPlugin, requestContextPlugin, tenantContextPlugin } from "@idme/common-middleware";
import { registerRoleRoutes } from "./roles";
import { RoleRepository } from "../repositories/role.repository";
import { AssignmentRepository } from "../repositories/assignment.repository";
import { AuditEmitter } from "../services/audit-emitter";

const TENANT_ID = "550e8400-e29b-41d4-a716-446655440000";
const HEADERS = { "x-authz-tenant-id": TENANT_ID };

function createMockRoleRepo(): jest.Mocked<RoleRepository> {
  return {
    list: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    replacePermissions: jest.fn()
  } as unknown as jest.Mocked<RoleRepository>;
}

function createMockAssignmentRepo(): jest.Mocked<AssignmentRepository> {
  return {
    create: jest.fn(),
    remove: jest.fn(),
    findById: jest.fn()
  } as unknown as jest.Mocked<AssignmentRepository>;
}

async function buildTestApp(roleRepo: jest.Mocked<RoleRepository>, assignmentRepo: jest.Mocked<AssignmentRepository>) {
  const app = Fastify({ logger: false });
  await app.register(errorHandlerPlugin);
  await app.register(requestContextPlugin);
  await app.register(tenantContextPlugin);

  const auditEmitter = { emit: jest.fn().mockResolvedValue(undefined) } as unknown as AuditEmitter;
  await app.register(registerRoleRoutes, { roleRepo, assignmentRepo, auditEmitter });
  return app;
}

describe("role routes", () => {
  let roleRepo: jest.Mocked<RoleRepository>;
  let assignmentRepo: jest.Mocked<AssignmentRepository>;

  beforeEach(() => {
    roleRepo = createMockRoleRepo();
    assignmentRepo = createMockAssignmentRepo();
  });

  describe("GET /authz/v2/roles", () => {
    it("returns paginated roles", async () => {
      roleRepo.list.mockResolvedValue({
        data: [
          { id: "r1", tenant_id: TENANT_ID, name: "Admin", description: null, metadata: {}, created_at: new Date(), updated_at: new Date() }
        ],
        has_more: false
      });

      const app = await buildTestApp(roleRepo, assignmentRepo);
      const res = await app.inject({
        method: "GET",
        url: "/authz/v2/roles",
        headers: HEADERS
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].id).toBe("rol_r1");
    });
  });

  describe("POST /authz/v2/roles", () => {
    it("returns 201 on success", async () => {
      roleRepo.create.mockResolvedValue({
        id: "r1", tenant_id: TENANT_ID, name: "Admin", description: null,
        metadata: {}, created_at: new Date(), updated_at: new Date()
      });

      const app = await buildTestApp(roleRepo, assignmentRepo);
      const res = await app.inject({
        method: "POST",
        url: "/authz/v2/roles",
        headers: { ...HEADERS, "content-type": "application/json" },
        payload: { name: "Admin" }
      });

      expect(res.statusCode).toBe(201);
    });
  });

  describe("GET /authz/v2/roles/:roleId", () => {
    it("returns 404 when not found", async () => {
      roleRepo.findById.mockResolvedValue(null);

      const app = await buildTestApp(roleRepo, assignmentRepo);
      const res = await app.inject({
        method: "GET",
        url: "/authz/v2/roles/rol_nonexistent",
        headers: HEADERS
      });

      expect(res.statusCode).toBe(404);
    });
  });
});
