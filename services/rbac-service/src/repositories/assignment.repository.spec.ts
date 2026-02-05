import { Pool, PoolClient, QueryResult } from "pg";
import { AssignmentRepository } from "./assignment.repository";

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

const USER_ID = "11111111-1111-1111-1111-111111111111";
const ROLE_ID = "22222222-2222-2222-2222-222222222222";
const GRANTER_ID = "33333333-3333-3333-3333-333333333333";

describe("AssignmentRepository", () => {
  let mockClient: PoolClient & { query: jest.Mock };
  let mockPool: Pool;
  let repo: AssignmentRepository;

  beforeEach(() => {
    mockClient = createMockClient();
    mockPool = createMockPool(mockClient);
    repo = new AssignmentRepository(mockPool);
  });

  describe("create", () => {
    it("creates an assignment", async () => {
      const assignment = {
        id: "a1", user_id: USER_ID, role_id: ROLE_ID,
        assignment_type: "permanent", expires_at: null,
        granted_by: GRANTER_ID, created_at: new Date()
      };
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: [assignment] });

      const result = await repo.create("t1", {
        user_id: USER_ID,
        role_id: ROLE_ID,
        assignment_type: "permanent",
        granted_by: GRANTER_ID
      });
      expect(result.user_id).toBe(USER_ID);
    });
  });

  describe("remove", () => {
    it("returns true when deleted", async () => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rowCount: 1 });

      const result = await repo.remove("t1", USER_ID, ROLE_ID);
      expect(result).toBe(true);
    });

    it("returns false when not found", async () => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rowCount: 0 });

      const result = await repo.remove("t1", USER_ID, ROLE_ID);
      expect(result).toBe(false);
    });
  });

  describe("findById", () => {
    it("returns null when not found", async () => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: [] });

      const result = await repo.findById("t1", "nonexistent");
      expect(result).toBeNull();
    });
  });
});
