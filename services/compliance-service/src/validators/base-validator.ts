export interface ValidationFinding {
  control_id: string;
  control_title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'pass' | 'fail' | 'warning' | 'not_applicable';
  message: string;
  remediation?: string;
  auto_fixable: boolean;
  fix_type?: string;
}

export interface ValidationResult {
  findings: ValidationFinding[];
  passed: number;
  failed: number;
  total: number;
}

export interface PolicyDefinition {
  name?: string;
  description?: string;
  rules?: Array<{
    effect?: string;
    resources?: string[];
    actions?: string[];
    conditions?: Record<string, unknown>;
  }>;
  conditions?: Record<string, unknown>;
  obligations?: Array<{
    type?: string;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}

export interface ControlConfig {
  control_id: string;
  title: string;
  description?: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  check_config: Record<string, unknown>;
  auto_fix_config?: Record<string, unknown> | null;
  remediation?: string;
}

export abstract class BaseValidator {
  abstract frameworkCode: string;

  abstract validate(policy: PolicyDefinition, controls: ControlConfig[]): ValidationResult;

  protected checkPolicyHasRules(policy: PolicyDefinition, control: ControlConfig): ValidationFinding {
    const config = control.check_config;
    const minRules = (config.min_rules as number) || 1;
    const rules = policy.rules || [];

    if (rules.length < minRules) {
      return {
        control_id: control.control_id,
        control_title: control.title,
        severity: control.severity,
        status: 'fail',
        message: `Policy must have at least ${minRules} rule(s). Found ${rules.length}.`,
        remediation: control.remediation,
        auto_fixable: false,
      };
    }

    if (config.requires_effect) {
      const hasEffect = rules.some(r => r.effect);
      if (!hasEffect) {
        return {
          control_id: control.control_id,
          control_title: control.title,
          severity: control.severity,
          status: 'fail',
          message: 'Rules must have explicit effect (allow/deny).',
          remediation: control.remediation,
          auto_fixable: false,
        };
      }
    }

    return {
      control_id: control.control_id,
      control_title: control.title,
      severity: control.severity,
      status: 'pass',
      message: `Policy has ${rules.length} rule(s) with proper configuration.`,
      auto_fixable: false,
    };
  }

  protected checkHasObligation(policy: PolicyDefinition, control: ControlConfig): ValidationFinding {
    const config = control.check_config;
    const obligationType = config.obligation_type as string;
    const obligations = policy.obligations || [];

    const found = obligations.find(o => o.type === obligationType);

    if (!found) {
      return {
        control_id: control.control_id,
        control_title: control.title,
        severity: control.severity,
        status: 'fail',
        message: `Missing required obligation: ${obligationType}.`,
        remediation: control.remediation,
        auto_fixable: !!control.auto_fix_config,
        fix_type: control.auto_fix_config?.fix_type as string | undefined,
      };
    }

    // Check min_level if applicable
    if (config.min_level) {
      const levels = ['low', 'standard', 'high'];
      const requiredIdx = levels.indexOf(config.min_level as string);
      const actualIdx = levels.indexOf((found.level as string) || 'low');
      if (actualIdx < requiredIdx) {
        return {
          control_id: control.control_id,
          control_title: control.title,
          severity: control.severity,
          status: 'fail',
          message: `Obligation ${obligationType} level must be at least '${config.min_level}', found '${found.level || 'low'}'.`,
          remediation: control.remediation,
          auto_fixable: !!control.auto_fix_config,
          fix_type: control.auto_fix_config?.fix_type as string | undefined,
        };
      }
    }

    // Check max_seconds for session_timeout
    if (config.max_seconds && obligationType === 'session_timeout') {
      const timeout = (found.timeout_seconds as number) || Infinity;
      if (timeout > (config.max_seconds as number)) {
        return {
          control_id: control.control_id,
          control_title: control.title,
          severity: control.severity,
          status: 'fail',
          message: `Session timeout ${timeout}s exceeds maximum ${config.max_seconds}s.`,
          remediation: control.remediation,
          auto_fixable: !!control.auto_fix_config,
          fix_type: control.auto_fix_config?.fix_type as string | undefined,
        };
      }
    }

    return {
      control_id: control.control_id,
      control_title: control.title,
      severity: control.severity,
      status: 'pass',
      message: `Obligation ${obligationType} is properly configured.`,
      auto_fixable: false,
    };
  }

  protected checkHasCondition(policy: PolicyDefinition, control: ControlConfig): ValidationFinding {
    const config = control.check_config;
    const conditionType = config.condition_type as string;

    // Check in top-level conditions
    const conditions = policy.conditions || {};
    // Check in rule-level conditions
    const ruleConditions = (policy.rules || []).flatMap(r =>
      r.conditions ? Object.entries(r.conditions) : []
    );

    const hasCondition = conditions[conditionType] !== undefined ||
      ruleConditions.some(([key]) => key === conditionType) ||
      conditions['mfa_required'] !== undefined ||
      conditions['authentication'] !== undefined;

    // For MFA checks
    if (conditionType === 'mfa_required' || (conditionType === 'authentication' && config.required_method === 'mfa')) {
      const hasMfa = conditions['mfa_required'] === true ||
        conditions['authentication'] === 'mfa' ||
        (conditions['authentication'] as Record<string, unknown>)?.method === 'mfa' ||
        ruleConditions.some(([key, val]) => key === 'mfa_required' && val === true);

      if (!hasMfa) {
        return {
          control_id: control.control_id,
          control_title: control.title,
          severity: control.severity,
          status: 'fail',
          message: 'Multi-factor authentication is not configured.',
          remediation: control.remediation,
          auto_fixable: !!control.auto_fix_config,
          fix_type: control.auto_fix_config?.fix_type as string | undefined,
        };
      }

      return {
        control_id: control.control_id,
        control_title: control.title,
        severity: control.severity,
        status: 'pass',
        message: 'Multi-factor authentication is configured.',
        auto_fixable: false,
      };
    }

    if (!hasCondition) {
      return {
        control_id: control.control_id,
        control_title: control.title,
        severity: control.severity,
        status: 'fail',
        message: `Missing required condition: ${conditionType}.`,
        remediation: control.remediation,
        auto_fixable: !!control.auto_fix_config,
        fix_type: control.auto_fix_config?.fix_type as string | undefined,
      };
    }

    return {
      control_id: control.control_id,
      control_title: control.title,
      severity: control.severity,
      status: 'pass',
      message: `Condition ${conditionType} is present.`,
      auto_fixable: false,
    };
  }

  protected checkNoWildcardResources(policy: PolicyDefinition, control: ControlConfig): ValidationFinding {
    const rules = policy.rules || [];
    const wildcardRules = rules.filter(r =>
      r.resources?.some(res => res === '*' || res === '**')
    );

    if (wildcardRules.length > 0) {
      return {
        control_id: control.control_id,
        control_title: control.title,
        severity: control.severity,
        status: 'fail',
        message: `Found ${wildcardRules.length} rule(s) with wildcard resource access.`,
        remediation: control.remediation,
        auto_fixable: false,
      };
    }

    if (control.check_config.check_deny_rules) {
      const hasDeny = rules.some(r => r.effect === 'deny');
      if (!hasDeny) {
        return {
          control_id: control.control_id,
          control_title: control.title,
          severity: control.severity,
          status: 'warning',
          message: 'No explicit deny rules found. Consider adding deny rules for defense in depth.',
          remediation: control.remediation,
          auto_fixable: false,
        };
      }
    }

    return {
      control_id: control.control_id,
      control_title: control.title,
      severity: control.severity,
      status: 'pass',
      message: 'No wildcard resource access found.',
      auto_fixable: false,
    };
  }

  protected checkPolicyHasCondition(policy: PolicyDefinition, control: ControlConfig): ValidationFinding {
    const conditionField = control.check_config.condition_field as string;
    const conditions = policy.conditions || {};
    const ruleConditions = (policy.rules || []).flatMap(r =>
      r.conditions ? Object.keys(r.conditions) : []
    );

    const hasField = conditions[conditionField] !== undefined ||
      ruleConditions.includes(conditionField);

    if (!hasField) {
      return {
        control_id: control.control_id,
        control_title: control.title,
        severity: control.severity,
        status: 'fail',
        message: `Missing required condition field: ${conditionField}.`,
        remediation: control.remediation,
        auto_fixable: false,
      };
    }

    return {
      control_id: control.control_id,
      control_title: control.title,
      severity: control.severity,
      status: 'pass',
      message: `Condition field ${conditionField} is present.`,
      auto_fixable: false,
    };
  }

  protected validateControl(policy: PolicyDefinition, control: ControlConfig): ValidationFinding {
    const checkType = control.check_config.check_type as string;

    switch (checkType) {
      case 'policy_has_rules':
        return this.checkPolicyHasRules(policy, control);
      case 'has_obligation':
        return this.checkHasObligation(policy, control);
      case 'has_condition':
        return this.checkHasCondition(policy, control);
      case 'no_wildcard_resources':
        return this.checkNoWildcardResources(policy, control);
      case 'policy_has_condition':
        return this.checkPolicyHasCondition(policy, control);
      default:
        return {
          control_id: control.control_id,
          control_title: control.title,
          severity: control.severity,
          status: 'not_applicable',
          message: `Unknown check type: ${checkType}`,
          auto_fixable: false,
        };
    }
  }
}
