"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const pagination_1 = require("./pagination");
describe("pagination", () => {
    describe("encodeCursor / decodeCursor", () => {
        it("round-trips a value", () => {
            const original = "2024-01-15T10:30:00Z|550e8400";
            const encoded = (0, pagination_1.encodeCursor)(original);
            const decoded = (0, pagination_1.decodeCursor)(encoded);
            expect(decoded).toBe(original);
        });
        it("produces URL-safe output", () => {
            const encoded = (0, pagination_1.encodeCursor)("some+value/with=special&chars");
            expect(encoded).not.toContain("+");
            expect(encoded).not.toContain("/");
            expect(encoded).not.toContain("=");
        });
    });
    describe("parsePaginationParams", () => {
        it("uses defaults when no params provided", () => {
            const result = (0, pagination_1.parsePaginationParams)({});
            expect(result.size).toBe(25);
            expect(result.cursor).toBeUndefined();
        });
        it("respects provided size", () => {
            const result = (0, pagination_1.parsePaginationParams)({ size: "10" });
            expect(result.size).toBe(10);
        });
        it("caps at max page size", () => {
            const result = (0, pagination_1.parsePaginationParams)({ size: "500" });
            expect(result.size).toBe(100);
        });
        it("ignores invalid size", () => {
            const result = (0, pagination_1.parsePaginationParams)({ size: "abc" });
            expect(result.size).toBe(25);
        });
        it("passes cursor through", () => {
            const result = (0, pagination_1.parsePaginationParams)({ cursor: "abc123" });
            expect(result.cursor).toBe("abc123");
        });
    });
    describe("buildPaginatedResult", () => {
        it("returns has_more=false when data fits in page", () => {
            const items = [{ id: "1" }, { id: "2" }];
            const result = (0, pagination_1.buildPaginatedResult)(items, 10, (item) => item.id);
            expect(result.data).toHaveLength(2);
            expect(result.pagination.has_more).toBe(false);
            expect(result.pagination.next_cursor).toBeUndefined();
        });
        it("returns has_more=true when more data exists", () => {
            const items = [{ id: "1" }, { id: "2" }, { id: "3" }];
            const result = (0, pagination_1.buildPaginatedResult)(items, 2, (item) => item.id);
            expect(result.data).toHaveLength(2);
            expect(result.pagination.has_more).toBe(true);
            expect(result.pagination.next_cursor).toBeDefined();
            expect((0, pagination_1.decodeCursor)(result.pagination.next_cursor)).toBe("2");
        });
    });
});
