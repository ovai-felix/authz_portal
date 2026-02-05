"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ID_PREFIXES = void 0;
exports.generateId = generateId;
exports.generateUUID = generateUUID;
exports.toPublicId = toPublicId;
exports.fromPublicId = fromPublicId;
exports.stripPrefix = stripPrefix;
const nanoid_1 = require("nanoid");
const crypto_1 = require("crypto");
exports.ID_PREFIXES = {
    pol: "pol",
    rol: "rol",
    asn: "asn",
    aud: "aud",
    pv: "pv",
    wfe: "wfe",
    perm: "perm",
    abac: "abac",
    cv: "cv",
    cf: "cf",
    caf: "caf",
    adoc: "adoc",
    alert: "alert",
};
function generateId(prefix) {
    return `${prefix}_${(0, nanoid_1.nanoid)(21)}`;
}
function generateUUID() {
    return (0, crypto_1.randomUUID)();
}
function toPublicId(prefix, uuid) {
    return `${prefix}_${uuid}`;
}
function fromPublicId(prefixedId) {
    const separatorIndex = prefixedId.indexOf("_");
    if (separatorIndex === -1) {
        throw new Error(`Invalid prefixed ID: ${prefixedId}`);
    }
    return {
        prefix: prefixedId.substring(0, separatorIndex),
        uuid: prefixedId.substring(separatorIndex + 1)
    };
}
function stripPrefix(prefixedId) {
    return fromPublicId(prefixedId).uuid;
}
