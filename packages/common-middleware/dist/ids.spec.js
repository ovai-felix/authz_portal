"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ids_1 = require("./ids");
describe("ids", () => {
    describe("generateId", () => {
        it("generates an ID with the given prefix", () => {
            const id = (0, ids_1.generateId)("pol");
            expect(id).toMatch(/^pol_/);
            expect(id.length).toBeGreaterThan(4);
        });
        it("generates unique IDs", () => {
            const ids = new Set(Array.from({ length: 100 }, () => (0, ids_1.generateId)("rol")));
            expect(ids.size).toBe(100);
        });
    });
    describe("generateUUID", () => {
        it("generates a valid UUID", () => {
            const uuid = (0, ids_1.generateUUID)();
            expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
        });
    });
    describe("toPublicId", () => {
        it("prepends prefix to UUID", () => {
            const result = (0, ids_1.toPublicId)("pol", "550e8400-e29b-41d4-a716-446655440000");
            expect(result).toBe("pol_550e8400-e29b-41d4-a716-446655440000");
        });
    });
    describe("fromPublicId", () => {
        it("splits prefix and UUID", () => {
            const result = (0, ids_1.fromPublicId)("pol_550e8400-e29b-41d4-a716-446655440000");
            expect(result.prefix).toBe("pol");
            expect(result.uuid).toBe("550e8400-e29b-41d4-a716-446655440000");
        });
        it("throws on invalid format", () => {
            expect(() => (0, ids_1.fromPublicId)("invalidid")).toThrow("Invalid prefixed ID");
        });
    });
    describe("stripPrefix", () => {
        it("removes prefix from ID", () => {
            const uuid = (0, ids_1.stripPrefix)("pol_550e8400-e29b-41d4-a716-446655440000");
            expect(uuid).toBe("550e8400-e29b-41d4-a716-446655440000");
        });
    });
});
