"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const policy_handler_1 = require("./policy.handler");
function createMockRepo() {
    return {
        create: jest.fn(),
        findById: jest.fn(),
        findByName: jest.fn(),
        updateVersion: jest.fn(),
        publishVersion: jest.fn()
    };
}
function createMockAuditEmitter() {
    return {
        emit: jest.fn().mockResolvedValue(undefined)
    };
}
function createMockRequest(overrides = {}) {
    return {
        body: overrides.body ?? {},
        params: overrides.params ?? {},
        tenantId: overrides.tenantId ?? TENANT_ID,
        log: { info: jest.fn(), error: jest.fn() }
    };
}
function createMockReply() {
    const reply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn().mockReturnThis()
    };
    return reply;
}
const USER_ID = "11111111-1111-1111-1111-111111111111";
const TENANT_ID = "22222222-2222-2222-2222-222222222222";
const samplePolicy = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    tenant_id: TENANT_ID,
    type: "access",
    name: "test-policy",
    status: "draft",
    hash: "abc123",
    current_version: 1,
    created_by: USER_ID,
    created_at: new Date("2024-01-01"),
    updated_at: new Date("2024-01-01"),
    current_version_detail: {
        id: "660e8400-e29b-41d4-a716-446655440000",
        policy_id: "550e8400-e29b-41d4-a716-446655440000",
        version: 1,
        definition_yaml: "rules: []",
        change_notes: null,
        hash: "def456",
        approved_by: null,
        approved_at: null,
        created_by: USER_ID,
        created_at: new Date("2024-01-01"),
        revision: 0
    }
};
describe("policy handlers", () => {
    let repo;
    let auditEmitter;
    let handlers;
    beforeEach(() => {
        repo = createMockRepo();
        auditEmitter = createMockAuditEmitter();
        handlers = (0, policy_handler_1.createPolicyHandlers)(repo, auditEmitter);
    });
    describe("createPolicy", () => {
        it("creates a policy and returns 201", async () => {
            repo.findByName.mockResolvedValue(null);
            repo.create.mockResolvedValue(samplePolicy);
            const request = createMockRequest({
                body: {
                    name: "test-policy",
                    type: "access",
                    definition_yaml: "rules: []",
                    created_by: USER_ID
                }
            });
            const reply = createMockReply();
            await handlers.createPolicy(request, reply);
            expect(reply.status).toHaveBeenCalledWith(201);
            expect(reply.send).toHaveBeenCalledWith(expect.objectContaining({
                id: expect.stringContaining("pol_"),
                name: "test-policy"
            }));
            expect(auditEmitter.emit).toHaveBeenCalled();
        });
        it("throws conflict when name exists", async () => {
            repo.findByName.mockResolvedValue(samplePolicy);
            const request = createMockRequest({
                body: {
                    name: "test-policy",
                    type: "access",
                    definition_yaml: "rules: []",
                    created_by: USER_ID
                }
            });
            const reply = createMockReply();
            await expect(handlers.createPolicy(request, reply)).rejects.toThrow("already exists");
        });
    });
    describe("getPolicy", () => {
        it("returns policy when found", async () => {
            repo.findById.mockResolvedValue(samplePolicy);
            const request = createMockRequest({
                params: { policyId: "pol_550e8400-e29b-41d4-a716-446655440000" }
            });
            const reply = createMockReply();
            await handlers.getPolicy(request, reply);
            expect(reply.send).toHaveBeenCalledWith(expect.objectContaining({
                id: "pol_550e8400-e29b-41d4-a716-446655440000"
            }));
        });
        it("throws notFound when missing", async () => {
            repo.findById.mockResolvedValue(null);
            const request = createMockRequest({
                params: { policyId: "pol_nonexistent" }
            });
            const reply = createMockReply();
            await expect(handlers.getPolicy(request, reply)).rejects.toThrow("not found");
        });
    });
    describe("publishPolicy", () => {
        it("publishes and emits audit event", async () => {
            const published = { ...samplePolicy, status: "active" };
            repo.publishVersion.mockResolvedValue(published);
            const request = createMockRequest({
                params: { policyId: "pol_550e8400-e29b-41d4-a716-446655440000" },
                body: { approved_by: USER_ID }
            });
            const reply = createMockReply();
            await handlers.publishPolicy(request, reply);
            expect(reply.send).toHaveBeenCalledWith(expect.objectContaining({ status: "active" }));
            expect(auditEmitter.emit).toHaveBeenCalledWith(expect.objectContaining({ event_type: "policy.published" }));
        });
    });
});
