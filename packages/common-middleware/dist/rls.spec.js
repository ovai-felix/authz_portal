"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const rls_1 = require("./rls");
describe("withTenant", () => {
    let mockPool;
    let mockClient;
    beforeEach(() => {
        mockClient = {
            query: jest.fn().mockResolvedValue({ rows: [] }),
            release: jest.fn()
        };
        mockPool = {
            connect: jest.fn().mockResolvedValue(mockClient)
        };
    });
    it("sets tenant context and runs function", async () => {
        const result = await (0, rls_1.withTenant)(mockPool, "tenant-123", async (client) => {
            return client.query("SELECT 1");
        });
        expect(mockPool.connect).toHaveBeenCalledTimes(1);
        expect(mockClient.query).toHaveBeenCalledWith("SET LOCAL app.current_tenant = $1", ["tenant-123"]);
        expect(mockClient.release).toHaveBeenCalledTimes(1);
    });
    it("releases client even on error", async () => {
        await expect((0, rls_1.withTenant)(mockPool, "tenant-123", async () => {
            throw new Error("Test error");
        })).rejects.toThrow("Test error");
        expect(mockClient.release).toHaveBeenCalledTimes(1);
    });
    it("returns the function result", async () => {
        const result = await (0, rls_1.withTenant)(mockPool, "tenant-123", async () => {
            return { id: "123", name: "test" };
        });
        expect(result).toEqual({ id: "123", name: "test" });
    });
});
