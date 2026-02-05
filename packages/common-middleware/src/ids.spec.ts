import { generateId, generateUUID, toPublicId, fromPublicId, stripPrefix } from "./ids";

describe("ids", () => {
  describe("generateId", () => {
    it("generates an ID with the given prefix", () => {
      const id = generateId("pol");
      expect(id).toMatch(/^pol_/);
      expect(id.length).toBeGreaterThan(4);
    });

    it("generates unique IDs", () => {
      const ids = new Set(Array.from({ length: 100 }, () => generateId("rol")));
      expect(ids.size).toBe(100);
    });
  });

  describe("generateUUID", () => {
    it("generates a valid UUID", () => {
      const uuid = generateUUID();
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    });
  });

  describe("toPublicId", () => {
    it("prepends prefix to UUID", () => {
      const result = toPublicId("pol", "550e8400-e29b-41d4-a716-446655440000");
      expect(result).toBe("pol_550e8400-e29b-41d4-a716-446655440000");
    });
  });

  describe("fromPublicId", () => {
    it("splits prefix and UUID", () => {
      const result = fromPublicId("pol_550e8400-e29b-41d4-a716-446655440000");
      expect(result.prefix).toBe("pol");
      expect(result.uuid).toBe("550e8400-e29b-41d4-a716-446655440000");
    });

    it("throws on invalid format", () => {
      expect(() => fromPublicId("invalidid")).toThrow("Invalid prefixed ID");
    });
  });

  describe("stripPrefix", () => {
    it("removes prefix from ID", () => {
      const uuid = stripPrefix("pol_550e8400-e29b-41d4-a716-446655440000");
      expect(uuid).toBe("550e8400-e29b-41d4-a716-446655440000");
    });
  });
});
