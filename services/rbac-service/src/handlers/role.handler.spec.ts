import { RoleRepository } from "../repositories/role.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { createRoleHandlers } from "./role.handler";

const TENANT_ID = "22222222-2222-2222-2222-222222222222";

function createMockRepo(): jest.Mocked<RoleRepository> {
  return {
    list: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    replacePermissions: jest.fn()
  } as unknown as jest.Mocked<RoleRepository>;
}

function createMockAuditEmitter(): jest.Mocked<AuditEmitter> {
  return { emit: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditEmitter>;
}

function createMockRequest(overrides: Partial<{ body: unknown; params: unknown; query: unknown; tenantId: string }> = {}) {
  return {
    body: overrides.body ?? {},
    params: overrides.params ?? {},
    query: overrides.query ?? {},
    tenantId: overrides.tenantId ?? TENANT_ID,
    log: { info: jest.fn(), error: jest.fn() }
  } as any;
}

function createMockReply() {
  const reply: any = {
    status: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis()
  };
  return reply;
}

const sampleRole = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  tenant_id: TENANT_ID,
  name: "Admin",
  description: "Administrator role",
  metadata: {},
  created_at: new Date("2024-01-01"),
  updated_at: new Date("2024-01-01")
};

describe("role handlers", () => {
  let repo: jest.Mocked<RoleRepository>;
  let auditEmitter: jest.Mocked<AuditEmitter>;
  let handlers: ReturnType<typeof createRoleHandlers>;

  beforeEach(() => {
    repo = createMockRepo();
    auditEmitter = createMockAuditEmitter();
    handlers = createRoleHandlers(repo, auditEmitter);
  });

  describe("listRoles", () => {
    it("returns paginated roles", async () => {
      repo.list.mockResolvedValue({ data: [sampleRole], has_more: false });
      const request = createMockRequest({ query: {} });
      const reply = createMockReply();

      await handlers.listRoles(request, reply);

      expect(reply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({ id: expect.stringContaining("rol_") })
          ])
        })
      );
    });
  });

  describe("createRole", () => {
    it("creates a role and returns 201", async () => {
      repo.create.mockResolvedValue(sampleRole);
      const request = createMockRequest({
        body: { name: "Admin", description: "Administrator role" }
      });
      const reply = createMockReply();

      await handlers.createRole(request, reply);

      expect(reply.status).toHaveBeenCalledWith(201);
      expect(auditEmitter.emit).toHaveBeenCalled();
    });
  });

  describe("getRole", () => {
    it("returns role when found", async () => {
      repo.findById.mockResolvedValue(sampleRole);
      const request = createMockRequest({
        params: { roleId: "rol_550e8400-e29b-41d4-a716-446655440000" }
      });
      const reply = createMockReply();

      await handlers.getRole(request, reply);

      expect(reply.send).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Admin" })
      );
    });

    it("throws notFound when missing", async () => {
      repo.findById.mockResolvedValue(null);
      const request = createMockRequest({ params: { roleId: "rol_nonexistent" } });
      const reply = createMockReply();

      await expect(handlers.getRole(request, reply)).rejects.toThrow("not found");
    });
  });
});
