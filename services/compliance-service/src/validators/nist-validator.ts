import { BaseValidator, PolicyDefinition, ControlConfig, ValidationResult } from './base-validator';

export class NISTValidator extends BaseValidator {
  frameworkCode = 'NIST_800_53';

  validate(policy: PolicyDefinition, controls: ControlConfig[]): ValidationResult {
    const findings = controls.map(control => this.validateControl(policy, control));
    return {
      findings,
      passed: findings.filter(f => f.status === 'pass').length,
      failed: findings.filter(f => f.status === 'fail').length,
      total: findings.length,
    };
  }
}
