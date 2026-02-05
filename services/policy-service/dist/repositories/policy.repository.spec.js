"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const policy_repository_1 = require("./policy.repository");
function createMockClient() {
    const client = {
        query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0, command: "", oid: 0, fields: [] }),
        release: jest.fn()
    };
    return client;
}
function createMockPool(client) {
    return {
        connect: jest.fn().mockResolvedValue(client)
    };
}
describe("PolicyRepository", () => {
    let mockClient;
    let mockPool;
    let repo;
    beforeEach(() => {
        mockClient = createMockClient();
        mockPool = createMockPool(mockClient);
        repo = new policy_repository_1.PolicyRepository(mockPool);
    });
    describe("create", () => {
        it("inserts policy and version, records workflow event", async () => {
            const policy = {
                id: "550e8400-e29b-41d4-a716-446655440000",
                tenant_id: "tenant-1",
                type: "access",
                name: "test-policy",
                status: "draft",
                hash: "abc",
                current_version: 1,
                created_by: "user-1",
                created_at: new Date(),
                updated_at: new Date()
            };
            const version = {
                id: "660e8400-e29b-41d4-a716-446655440000",
                policy_id: policy.id,
                version: 1,
                definition_yaml: "rules: []",
                change_notes: null,
                hash: "def",
                approved_by: null,
                approved_at: null,
                created_by: "user-1",
                created_at: new Date(),
                revision: 0
            };
            mockClient.query
                .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
                .mockResolvedValueOnce({ rows: [policy] }) // INSERT policy
                .mockResolvedValueOnce({ rows: [version] }) // INSERT version
                .mockResolvedValueOnce({ rows: [] }); // INSERT workflow event
            const result = await repo.create("tenant-1", {
                name: "test-policy",
                type: "access",
                definition_yaml: "rules: []",
                created_by: "user-1"
            });
            expect(result.id).toBe(policy.id);
            expect(result.current_version_detail).toEqual(version);
            expect(mockClient.query).toHaveBeenCalledTimes(4);
            expect(mockClient.release).toHaveBeenCalled();
        });
    });
    describe("findById", () => {
        it("returns null when policy not found", async () => {
            mockClient.query
                .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
                .mockResolvedValueOnce({ rows: [] }); // SELECT policy
            const result = await repo.findById("tenant-1", "nonexistent");
            expect(result).toBeNull();
        });
        it("returns policy with version details", async () => {
            const policy = {
                id: "pol-1",
                tenant_id: "tenant-1",
                type: "access",
                name: "test",
                status: "draft",
                hash: "abc",
                current_version: 1,
                created_by: "user-1",
                created_at: new Date(),
                updated_at: new Date()
            };
            const version = {
                id: "pv-1",
                policy_id: "pol-1",
                version: 1,
                definition_yaml: "rules: []",
                change_notes: null,
                hash: "def",
                approved_by: null,
                approved_at: null,
                created_by: "user-1",
                created_at: new Date(),
                revision: 0
            };
            mockClient.query
                .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
                .mockResolvedValueOnce({ rows: [policy] }) // SELECT policy
                .mockResolvedValueOnce({ rows: [version] }); // SELECT version
            const result = await repo.findById("tenant-1", "pol-1");
            expect(result?.id).toBe("pol-1");
            expect(result?.current_version_detail?.version).toBe(1);
        });
    });
    describe("findByName", () => {
        it("returns null when not found", async () => {
            mockClient.query
                .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
                .mockResolvedValueOnce({ rows: [] }); // SELECT
            const result = await repo.findByName("tenant-1", "nonexistent");
            expect(result).toBeNull();
        });
    });
    describe("updateVersion", () => {
        it("returns null on hash mismatch", async () => {
            mockClient.query
                .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
                .mockResolvedValueOnce({ rows: [] }); // UPDATE (no match)
            const result = await repo.updateVersion("tenant-1", "pol-1", 1, {
                definition_yaml: "rules: [new]",
                expected_hash: "wrong-hash",
                updated_by: "user-1"
            });
            expect(result).toBeNull();
        });
        it("returns updated version on success", async () => {
            const version = {
                id: "pv-1",
                policy_id: "pol-1",
                version: 1,
                definition_yaml: "rules: [new]",
                change_notes: null,
                hash: "newhash",
                approved_by: null,
                approved_at: null,
                created_by: "user-1",
                created_at: new Date(),
                revision: 1
            };
            mockClient.query
                .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
                .mockResolvedValueOnce({ rows: [version] }) // UPDATE version
                .mockResolvedValueOnce({ rows: [] }) // UPDATE policy hash
                .mockResolvedValueOnce({ rows: [] }); // INSERT workflow event
            const result = await repo.updateVersion("tenant-1", "pol-1", 1, {
                definition_yaml: "rules: [new]",
                expected_hash: "oldhash",
                updated_by: "user-1"
            });
            expect(result?.revision).toBe(1);
        });
    });
    describe("publishVersion", () => {
        it("returns null when policy not found", async () => {
            mockClient.query
                .mockResolvedValueOnce({ rows: [] }) // SET LOCAL
                .mockResolvedValueOnce({ rows: [] }) // BEGIN
                .mockResolvedValueOnce({ rows: [] }) // SELECT FOR UPDATE
                .mockResolvedValueOnce({ rows: [] }); // ROLLBACK
            const result = await repo.publishVersion("tenant-1", "nonexistent", "user-1");
            expect(result).toBeNull();
        });
    });
});
