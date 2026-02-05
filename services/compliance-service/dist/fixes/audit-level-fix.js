"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLevelFix = void 0;
const base_fix_1 = require("./base-fix");
class AuditLevelFix extends base_fix_1.BaseFix {
    fixType = "audit-level";
    controlId = "AU-2";
    description = "Sets audit logging obligation to high level";
    apply(policy) {
        const obligations = policy.obligations || [];
        const existing = obligations.findIndex((o) => o.type === "audit_logging");
        if (existing >= 0) {
            obligations[existing] = {
                ...obligations[existing],
                type: "audit_logging",
                level: "high",
            };
        }
        else {
            obligations.push({
                type: "audit_logging",
                level: "high",
                include_request_body: true,
                include_response_body: false,
            });
        }
        return { ...policy, obligations };
    }
}
exports.AuditLevelFix = AuditLevelFix;
