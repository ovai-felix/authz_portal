import { AssignmentRepository } from "../repositories/assignment.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { createAssignmentHandlers } from "./assignment.handler";

const TENANT_ID = "22222222-2222-2222-2222-222222222222";
const USER_ID = "11111111-1111-1111-1111-111111111111";
const ROLE_ID = "33333333-3333-3333-3333-333333333333";
const GRANTER_ID = "44444444-4444-4444-4444-444444444444";

function createMockRepo(): jest.Mocked<AssignmentRepository> {
  return {
    create: jest.fn(),
    remove: jest.fn(),
    findById: jest.fn()
  } as unknown as jest.Mocked<AssignmentRepository>;
}

function createMockAuditEmitter(): jest.Mocked<AuditEmitter> {
  return { emit: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditEmitter>;
}

function createMockRequest(overrides: Partial<{ body: unknown; params: unknown; tenantId: string }> = {}) {
  return {
    body: overrides.body ?? {},
    params: overrides.params ?? {},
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

describe("assignment handlers", () => {
  let repo: jest.Mocked<AssignmentRepository>;
  let auditEmitter: jest.Mocked<AuditEmitter>;
  let handlers: ReturnType<typeof createAssignmentHandlers>;

  beforeEach(() => {
    repo = createMockRepo();
    auditEmitter = createMockAuditEmitter();
    handlers = createAssignmentHandlers(repo, auditEmitter);
  });

  describe("assignRole", () => {
    it("creates assignment and returns 201", async () => {
      repo.create.mockResolvedValue({
        id: "asn-1",
        user_id: USER_ID,
        role_id: ROLE_ID,
        assignment_type: "permanent",
        expires_at: null,
        granted_by: GRANTER_ID,
        created_at: new Date()
      });

      const request = createMockRequest({
        body: {
          user_id: USER_ID,
          role_id: ROLE_ID,
          assignment_type: "permanent",
          granted_by: GRANTER_ID
        }
      });
      const reply = createMockReply();

      await handlers.assignRole(request, reply);

      expect(reply.status).toHaveBeenCalledWith(201);
      expect(auditEmitter.emit).toHaveBeenCalledWith(
        expect.objectContaining({ event_type: "role.assigned" })
      );
    });
  });

  describe("removeAssignment", () => {
    it("removes assignment and returns 204", async () => {
      repo.remove.mockResolvedValue(true);

      const request = createMockRequest({
        body: { user_id: USER_ID, role_id: ROLE_ID }
      });
      const reply = createMockReply();

      await handlers.removeAssignment(request, reply);

      expect(reply.status).toHaveBeenCalledWith(204);
    });

    it("throws notFound when assignment doesn't exist", async () => {
      repo.remove.mockResolvedValue(false);

      const request = createMockRequest({
        body: { user_id: USER_ID, role_id: ROLE_ID }
      });
      const reply = createMockReply();

      await expect(handlers.removeAssignment(request, reply)).rejects.toThrow("not found");
    });
  });
});
