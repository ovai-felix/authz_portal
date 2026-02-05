"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MfaFix = void 0;
const base_fix_1 = require("./base-fix");
class MfaFix extends base_fix_1.BaseFix {
    fixType = "mfa";
    controlId = "IA-2(1)";
    description = "Adds MFA condition requiring TOTP or WebAuthn authentication";
    apply(policy) {
        const conditions = policy.conditions || {};
        return {
            ...policy,
            conditions: {
                ...conditions,
                mfa_required: true,
                authentication: {
                    method: "mfa",
                    allowed_factors: ["totp", "webauthn"],
                },
            },
        };
    }
}
exports.MfaFix = MfaFix;
