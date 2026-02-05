"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const hash_1 = require("./hash");
describe("computeHash", () => {
    it("produces a consistent SHA256 hex digest", () => {
        const hash = (0, hash_1.computeHash)("hello world");
        expect(hash).toBe("b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9");
    });
    it("produces different hashes for different inputs", () => {
        const h1 = (0, hash_1.computeHash)("input1");
        const h2 = (0, hash_1.computeHash)("input2");
        expect(h1).not.toBe(h2);
    });
    it("produces a 64-character hex string", () => {
        const hash = (0, hash_1.computeHash)("test");
        expect(hash).toHaveLength(64);
        expect(hash).toMatch(/^[0-9a-f]+$/);
    });
});
