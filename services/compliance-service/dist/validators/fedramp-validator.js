"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FedRAMPValidator = void 0;
const base_validator_1 = require("./base-validator");
class FedRAMPValidator extends base_validator_1.BaseValidator {
    frameworkCode = 'FEDRAMP';
    validate(policy, controls) {
        const findings = controls.map(control => this.validateControl(policy, control));
        return {
            findings,
            passed: findings.filter(f => f.status === 'pass').length,
            failed: findings.filter(f => f.status === 'fail').length,
            total: findings.length,
        };
    }
}
exports.FedRAMPValidator = FedRAMPValidator;
