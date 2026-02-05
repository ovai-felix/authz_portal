import { Pool, PoolClient, QueryResult } from "pg";
import { AuditRepository } from "./audit.repository";

function createMockClient() {
  const client = {
    query: jest.fn<Promise<QueryResult>, [string, unknown[]?]>().mockResolvedValue({ rows: [], rowCount: 0, command: "", oid: 0, fields: [] }),
    release: jest.fn()
  };
  return client as unknown as PoolClient & { query: jest.Mock };
}

function createMockPool(client: PoolClient) {
  return { connect: jest.fn().mockResolvedValue(client) } as unknown as Pool;
}

const TENANT_ID = "11111111-1111-1111-1111-111111111111";

describe("AuditRepository", () => {
  let mockClient: PoolClient & { query: jest.Mock };
  let mockPool: Pool;
  let repo: AuditRepository;

  beforeEach(() => {
    mockClient = createMockClient();
    mockPool = createMockPool(mockClient);
    repo = new AuditRepository(mockPool);
  });

  describe("insert", () => {
    it("inserts event with hash chain (first event)", async () => {
      const event = {
        id: "e1",
        tenant_id: TENANT_ID,
        entity_type: "policy",
        entity_id: "pol-1",
        event_type: "policy.created",
        payload: { name: "test" },
        hash: "abc",
        prev_hash: null,
        created_at: new Date()
      };

      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: [{ lock_key: "123" }] }) // hashtext
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // pg_advisory_xact_lock
        .mockResolvedValueOnce({ rows: [] }) // SELECT prev hash (no prev events)
        .mockResolvedValueOnce({ rows: [event] }) // INSERT
        .mockResolvedValueOnce({ rows: [] }); // COMMIT

      const result = await repo.insert({
        tenant_id: TENANT_ID,
        entity_type: "policy",
        entity_id: "pol-1",
        event_type: "policy.created",
        payload: { name: "test" }
      });

      expect(result.id).toBe("e1");
      expect(result.prev_hash).toBeNull();
      expect(mockClient.release).toHaveBeenCalled();
    });

    it("inserts event with prev_hash from previous event", async () => {
      const event = {
        id: "e2",
        tenant_id: TENANT_ID,
        entity_type: "policy",
        entity_id: "pol-1",
        event_type: "policy.updated",
        payload: { version: 2 },
        hash: "def",
        prev_hash: "abc",
        created_at: new Date()
      };

      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: [{ lock_key: "123" }] }) // hashtext
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // pg_advisory_xact_lock
        .mockResolvedValueOnce({ rows: [{ hash: "abc" }] }) // SELECT prev hash
        .mockResolvedValueOnce({ rows: [event] }) // INSERT
        .mockResolvedValueOnce({ rows: [] }); // COMMIT

      const result = await repo.insert({
        tenant_id: TENANT_ID,
        entity_type: "policy",
        entity_id: "pol-1",
        event_type: "policy.updated",
        payload: { version: 2 }
      });

      expect(result.prev_hash).toBe("abc");
    });
  });

  describe("query", () => {
    it("returns paginated events without filters", async () => {
      const events = [
        {
          id: "e1", tenant_id: TENANT_ID, entity_type: "policy", entity_id: "pol-1",
          event_type: "policy.created", payload: {}, hash: "abc", prev_hash: null,
          created_at: new Date()
        }
      ];

      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: events });

      const result = await repo.query(TENANT_ID, {});
      expect(result.data).toHaveLength(1);
      expect(result.has_more).toBe(false);
    });

    it("applies entity_type filter", async () => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: [] });

      await repo.query(TENANT_ID, { entity_type: "role" });

      // Check that the query includes the entity_type filter
      const queryCall = mockClient.query.mock.calls[1];
      expect(queryCall[0]).toContain("entity_type");
      expect(queryCall[1]).toContain("role");
    });
  });
});
