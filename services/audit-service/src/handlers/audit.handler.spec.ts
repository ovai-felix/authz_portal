import { AuditRepository, AuditEventRow } from "../repositories/audit.repository";
import { createAuditHandlers } from "./audit.handler";

const TENANT_ID = "11111111-1111-1111-1111-111111111111";

function createMockRepo(): jest.Mocked<AuditRepository> {
  return {
    insert: jest.fn(),
    query: jest.fn()
  } as unknown as jest.Mocked<AuditRepository>;
}

function createMockRequest(overrides: Partial<{ body: unknown; query: unknown; tenantId: string }> = {}) {
  return {
    body: overrides.body ?? {},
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

const sampleEvent: AuditEventRow = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  tenant_id: TENANT_ID,
  entity_type: "policy",
  entity_id: "pol-1",
  event_type: "policy.created",
  payload: { name: "test" },
  hash: "abc123",
  prev_hash: null,
  created_at: new Date("2024-01-01")
};

describe("audit handlers", () => {
  let repo: jest.Mocked<AuditRepository>;
  let handlers: ReturnType<typeof createAuditHandlers>;

  beforeEach(() => {
    repo = createMockRepo();
    handlers = createAuditHandlers(repo);
  });

  describe("listEvents", () => {
    it("returns paginated events", async () => {
      repo.query.mockResolvedValue({ data: [sampleEvent], has_more: false });

      const request = createMockRequest({ query: {} });
      const reply = createMockReply();

      await handlers.listEvents(request, reply);

      expect(reply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              id: expect.stringContaining("aud_"),
              hash: "abc123"
            })
          ])
        })
      );
    });
  });

  describe("ingestEvent", () => {
    it("inserts event and returns 201", async () => {
      repo.insert.mockResolvedValue(sampleEvent);

      const request = createMockRequest({
        body: {
          tenant_id: TENANT_ID,
          entity_type: "policy",
          entity_id: "pol-1",
          event_type: "policy.created",
          payload: { name: "test" }
        }
      });
      const reply = createMockReply();

      await handlers.ingestEvent(request, reply);

      expect(reply.status).toHaveBeenCalledWith(201);
      expect(repo.insert).toHaveBeenCalled();
    });
  });
});
