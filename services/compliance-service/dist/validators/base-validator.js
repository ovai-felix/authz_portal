"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseValidator = void 0;
class BaseValidator {
    checkPolicyHasRules(policy, control) {
        const config = control.check_config;
        const minRules = config.min_rules || 1;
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
    checkHasObligation(policy, control) {
        const config = control.check_config;
        const obligationType = config.obligation_type;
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
                fix_type: control.auto_fix_config?.fix_type,
            };
        }
        // Check min_level if applicable
        if (config.min_level) {
            const levels = ['low', 'standard', 'high'];
            const requiredIdx = levels.indexOf(config.min_level);
            const actualIdx = levels.indexOf(found.level || 'low');
            if (actualIdx < requiredIdx) {
                return {
                    control_id: control.control_id,
                    control_title: control.title,
                    severity: control.severity,
                    status: 'fail',
                    message: `Obligation ${obligationType} level must be at least '${config.min_level}', found '${found.level || 'low'}'.`,
                    remediation: control.remediation,
                    auto_fixable: !!control.auto_fix_config,
                    fix_type: control.auto_fix_config?.fix_type,
                };
            }
        }
        // Check max_seconds for session_timeout
        if (config.max_seconds && obligationType === 'session_timeout') {
            const timeout = found.timeout_seconds || Infinity;
            if (timeout > config.max_seconds) {
                return {
                    control_id: control.control_id,
                    control_title: control.title,
                    severity: control.severity,
                    status: 'fail',
                    message: `Session timeout ${timeout}s exceeds maximum ${config.max_seconds}s.`,
                    remediation: control.remediation,
                    auto_fixable: !!control.auto_fix_config,
                    fix_type: control.auto_fix_config?.fix_type,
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
    checkHasCondition(policy, control) {
        const config = control.check_config;
        const conditionType = config.condition_type;
        // Check in top-level conditions
        const conditions = policy.conditions || {};
        // Check in rule-level conditions
        const ruleConditions = (policy.rules || []).flatMap(r => r.conditions ? Object.entries(r.conditions) : []);
        const hasCondition = conditions[conditionType] !== undefined ||
            ruleConditions.some(([key]) => key === conditionType) ||
            conditions['mfa_required'] !== undefined ||
            conditions['authentication'] !== undefined;
        // For MFA checks
        if (conditionType === 'mfa_required' || (conditionType === 'authentication' && config.required_method === 'mfa')) {
            const hasMfa = conditions['mfa_required'] === true ||
                conditions['authentication'] === 'mfa' ||
                conditions['authentication']?.method === 'mfa' ||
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
                    fix_type: control.auto_fix_config?.fix_type,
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
                fix_type: control.auto_fix_config?.fix_type,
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
    checkNoWildcardResources(policy, control) {
        const rules = policy.rules || [];
        const wildcardRules = rules.filter(r => r.resources?.some(res => res === '*' || res === '**'));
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
    checkPolicyHasCondition(policy, control) {
        const conditionField = control.check_config.condition_field;
        const conditions = policy.conditions || {};
        const ruleConditions = (policy.rules || []).flatMap(r => r.conditions ? Object.keys(r.conditions) : []);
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
    validateControl(policy, control) {
        const checkType = control.check_config.check_type;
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
exports.BaseValidator = BaseValidator;
