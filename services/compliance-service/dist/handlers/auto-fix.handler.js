"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAutoFixHandlers = createAutoFixHandlers;
const compliance_schemas_1 = require("../schemas/compliance.schemas");
const common_middleware_1 = require("@idme/common-middleware");
const yaml_1 = __importDefault(require("yaml"));
function createAutoFixHandlers(repo, auditEmitter, fixRegistry, validatorRegistry, scoringEngine) {
    return {
        async autoFix(request, reply) {
            const body = compliance_schemas_1.AutoFixRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            const policyId = body.policy_id.startsWith("pol_") ? (0, common_middleware_1.stripPrefix)(body.policy_id) : body.policy_id;
            const fix = fixRegistry.get(body.fix_type);
            if (!fix) {
                throw (0, common_middleware_1.badRequest)(`Unknown fix type: ${body.fix_type}`);
            }
            const result = fix.execute(body.definition_yaml);
            const record = await repo.createAutoFix(tenantId, {
                policy_id: policyId,
                fix_type: body.fix_type,
                control_id: body.control_id,
                original_yaml: result.original_yaml,
                fixed_yaml: result.fixed_yaml,
                applied_by: body.applied_by,
            });
            auditEmitter.emit({
                tenant_id: tenantId,
                entity_type: "compliance_auto_fix",
                entity_id: record.id,
                event_type: "compliance.auto_fix_applied",
                payload: {
                    policy_id: policyId,
                    fix_type: body.fix_type,
                    control_id: body.control_id,
                    fixed: result.fixed,
                },
            });
            return reply.status(201).send({
                id: (0, common_middleware_1.toPublicId)("caf", record.id),
                policy_id: (0, common_middleware_1.toPublicId)("pol", policyId),
                fix_type: body.fix_type,
                control_id: body.control_id,
                fixed: result.fixed,
                description: result.description,
                original_yaml: result.original_yaml,
                fixed_yaml: result.fixed_yaml,
                created_at: record.created_at,
            });
        },
        async autoFixAll(request, reply) {
            const body = compliance_schemas_1.AutoFixAllRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            const policyId = body.policy_id.startsWith("pol_") ? (0, common_middleware_1.stripPrefix)(body.policy_id) : body.policy_id;
            // Get all frameworks or specific one
            const frameworks = body.framework_code
                ? [await repo.getFrameworkByCode(body.framework_code)].filter(Boolean)
                : await repo.listFrameworks();
            let currentYaml = body.definition_yaml;
            const appliedFixes = [];
            for (const framework of frameworks) {
                if (!framework)
                    continue;
                const validator = validatorRegistry.get(framework.code);
                if (!validator)
                    continue;
                const controls = await repo.getControlsByFramework(framework.id);
                const controlConfigs = controls.map((c) => ({
                    control_id: c.control_id,
                    title: c.title,
                    description: c.description ?? undefined,
                    severity: c.severity,
                    category: c.category,
                    check_config: c.check_config,
                    auto_fix_config: c.auto_fix_config,
                    remediation: c.remediation ?? undefined,
                }));
                let policy;
                try {
                    policy = yaml_1.default.parse(currentYaml);
                }
                catch {
                    throw (0, common_middleware_1.badRequest)("Invalid YAML in definition_yaml");
                }
                const result = validator.validate(policy, controlConfigs);
                // Apply fixes for failed controls that are auto-fixable
                for (const finding of result.findings) {
                    if (finding.status === "fail" && finding.auto_fixable && finding.fix_type) {
                        const fix = fixRegistry.get(finding.fix_type);
                        if (!fix)
                            continue;
                        const fixResult = fix.execute(currentYaml);
                        if (fixResult.fixed) {
                            currentYaml = fixResult.fixed_yaml;
                            await repo.createAutoFix(tenantId, {
                                policy_id: policyId,
                                fix_type: finding.fix_type,
                                control_id: finding.control_id,
                                original_yaml: fixResult.original_yaml,
                                fixed_yaml: fixResult.fixed_yaml,
                                applied_by: body.applied_by,
                            });
                            appliedFixes.push({
                                fix_type: finding.fix_type,
                                control_id: finding.control_id,
                                fixed: true,
                                description: fixResult.description,
                            });
                        }
                    }
                }
            }
            auditEmitter.emit({
                tenant_id: tenantId,
                entity_type: "compliance_auto_fix",
                entity_id: policyId,
                event_type: "compliance.auto_fix_all_applied",
                payload: {
                    policy_id: policyId,
                    fixes_applied: appliedFixes.length,
                    fix_types: appliedFixes.map((f) => f.fix_type),
                },
            });
            return reply.status(201).send({
                policy_id: (0, common_middleware_1.toPublicId)("pol", policyId),
                original_yaml: body.definition_yaml,
                fixed_yaml: currentYaml,
                fixes_applied: appliedFixes,
                total_fixes: appliedFixes.length,
            });
        },
    };
}
