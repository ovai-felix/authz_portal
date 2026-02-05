import { encodeCursor, decodeCursor, parsePaginationParams, buildPaginatedResult } from "./pagination";

describe("pagination", () => {
  describe("encodeCursor / decodeCursor", () => {
    it("round-trips a value", () => {
      const original = "2024-01-15T10:30:00Z|550e8400";
      const encoded = encodeCursor(original);
      const decoded = decodeCursor(encoded);
      expect(decoded).toBe(original);
    });

    it("produces URL-safe output", () => {
      const encoded = encodeCursor("some+value/with=special&chars");
      expect(encoded).not.toContain("+");
      expect(encoded).not.toContain("/");
      expect(encoded).not.toContain("=");
    });
  });

  describe("parsePaginationParams", () => {
    it("uses defaults when no params provided", () => {
      const result = parsePaginationParams({});
      expect(result.size).toBe(25);
      expect(result.cursor).toBeUndefined();
    });

    it("respects provided size", () => {
      const result = parsePaginationParams({ size: "10" });
      expect(result.size).toBe(10);
    });

    it("caps at max page size", () => {
      const result = parsePaginationParams({ size: "500" });
      expect(result.size).toBe(100);
    });

    it("ignores invalid size", () => {
      const result = parsePaginationParams({ size: "abc" });
      expect(result.size).toBe(25);
    });

    it("passes cursor through", () => {
      const result = parsePaginationParams({ cursor: "abc123" });
      expect(result.cursor).toBe("abc123");
    });
  });

  describe("buildPaginatedResult", () => {
    it("returns has_more=false when data fits in page", () => {
      const items = [{ id: "1" }, { id: "2" }];
      const result = buildPaginatedResult(items, 10, (item) => item.id);
      expect(result.data).toHaveLength(2);
      expect(result.pagination.has_more).toBe(false);
      expect(result.pagination.next_cursor).toBeUndefined();
    });

    it("returns has_more=true when more data exists", () => {
      const items = [{ id: "1" }, { id: "2" }, { id: "3" }];
      const result = buildPaginatedResult(items, 2, (item) => item.id);
      expect(result.data).toHaveLength(2);
      expect(result.pagination.has_more).toBe(true);
      expect(result.pagination.next_cursor).toBeDefined();
      expect(decodeCursor(result.pagination.next_cursor!)).toBe("2");
    });
  });
});
