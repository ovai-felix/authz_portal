"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FixRegistry = void 0;
const session_timeout_fix_1 = require("./session-timeout-fix");
const mfa_fix_1 = require("./mfa-fix");
const data_masking_fix_1 = require("./data-masking-fix");
const audit_level_fix_1 = require("./audit-level-fix");
class FixRegistry {
    fixes = new Map();
    constructor() {
        this.register(new session_timeout_fix_1.SessionTimeoutFix());
        this.register(new mfa_fix_1.MfaFix());
        this.register(new data_masking_fix_1.DataMaskingFix());
        this.register(new audit_level_fix_1.AuditLevelFix());
    }
    register(fix) {
        this.fixes.set(fix.fixType, fix);
    }
    get(fixType) {
        return this.fixes.get(fixType);
    }
    getAll() {
        return Array.from(this.fixes.values());
    }
    getTypes() {
        return Array.from(this.fixes.keys());
    }
}
exports.FixRegistry = FixRegistry;
