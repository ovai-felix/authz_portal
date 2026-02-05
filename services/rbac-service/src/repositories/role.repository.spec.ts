import { Pool, PoolClient, QueryResult } from "pg";
import { RoleRepository } from "./role.repository";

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

describe("RoleRepository", () => {
  let mockClient: PoolClient & { query: jest.Mock };
  let mockPool: Pool;
  let repo: RoleRepository;

  beforeEach(() => {
    mockClient = createMockClient();
    mockPool = createMockPool(mockClient);
    repo = new RoleRepository(mockPool);
  });

  describe("list", () => {
    it("returns paginated roles without cursor", async () => {
      const roles = [
        { id: "r1", tenant_id: "t1", name: "Admin", description: null, metadata: {}, created_at: new Date(), updated_at: new Date() },
        { id: "r2", tenant_id: "t1", name: "Viewer", description: null, metadata: {}, created_at: new Date(), updated_at: new Date() }
      ];
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: roles });

      const result = await repo.list("t1", undefined, 25);
      expect(result.data).toHaveLength(2);
      expect(result.has_more).toBe(false);
    });
  });

  describe("create", () => {
    it("inserts a role", async () => {
      const role = {
        id: "r1", tenant_id: "t1", name: "Admin", description: "Admin role",
        metadata: {}, created_at: new Date(), updated_at: new Date()
      };
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: [role] });

      const result = await repo.create("t1", { name: "Admin", description: "Admin role" });
      expect(result.name).toBe("Admin");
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

  describe("update", () => {
    it("updates role fields", async () => {
      const updated = {
        id: "r1", tenant_id: "t1", name: "Super Admin", description: "Updated",
        metadata: {}, created_at: new Date(), updated_at: new Date()
      };
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: [updated] });

      const result = await repo.update("t1", "r1", { name: "Super Admin", description: "Updated" });
      expect(result?.name).toBe("Super Admin");
    });
  });

  describe("replacePermissions", () => {
    it("replaces permissions in a transaction", async () => {
      const perms = [
        { role_id: "r1", permission_id: "p1", scope: "tenant", created_at: new Date() }
      ];
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // DELETE
        .mockResolvedValueOnce({ rows: perms }) // INSERT
        .mockResolvedValueOnce({ rows: [] }); // COMMIT

      const result = await repo.replacePermissions("t1", "r1", [
        { permission_id: "p1", scope: "tenant" }
      ]);
      expect(result).toHaveLength(1);
    });
  });
});
