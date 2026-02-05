"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeHash = computeHash;
const crypto_1 = require("crypto");
function computeHash(content) {
    return (0, crypto_1.createHash)("sha256").update(content).digest("hex");
}
