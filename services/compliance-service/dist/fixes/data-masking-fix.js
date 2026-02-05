"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataMaskingFix = void 0;
const base_fix_1 = require("./base-fix");
class DataMaskingFix extends base_fix_1.BaseFix {
    fixType = "data-masking";
    controlId = "164.312(c)(1)";
    description = "Adds data_masking obligation for PII/PHI data protection";
    apply(policy) {
        const obligations = policy.obligations || [];
        const existing = obligations.findIndex((o) => o.type === "data_masking");
        if (existing >= 0) {
            const current = obligations[existing];
            const existingTypes = current.data_types || [];
            const newTypes = [...new Set([...existingTypes, "pii", "phi"])];
            obligations[existing] = {
                ...current,
                type: "data_masking",
                data_types: newTypes,
                masking_strategy: "redact",
            };
        }
        else {
            obligations.push({
                type: "data_masking",
                data_types: ["pii", "phi"],
                masking_strategy: "redact",
            });
        }
        return { ...policy, obligations };
    }
}
exports.DataMaskingFix = DataMaskingFix;
