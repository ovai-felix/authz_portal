import { FastifyRequest, FastifyReply } from "fastify";
import { ComplianceRepository } from "../repositories/compliance.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { FixRegistry } from "../fixes/registry";
import { ValidatorRegistry } from "../validators/registry";
import { ScoringEngine } from "../services/scoring-engine";
import { ControlConfig, PolicyDefinition } from "../validators/base-validator";
import {
  AutoFixRequestSchema,
  AutoFixAllRequestSchema,
} from "../schemas/compliance.schemas";
import { badRequest, toPublicId, stripPrefix } from "@idme/common-middleware";
import YAML from "yaml";

export function createAutoFixHandlers(
  repo: ComplianceRepository,
  auditEmitter: AuditEmitter,
  fixRegistry: FixRegistry,
  validatorRegistry: ValidatorRegistry,
  scoringEngine: ScoringEngine
) {
  return {
    async autoFix(request: FastifyRequest, reply: FastifyReply) {
      const body = AutoFixRequestSchema.parse(request.body);
      const tenantId = request.tenantId;
      const policyId = body.policy_id.startsWith("pol_") ? stripPrefix(body.policy_id) : body.policy_id;

      const fix = fixRegistry.get(body.fix_type);
      if (!fix) {
        throw badRequest(`Unknown fix type: ${body.fix_type}`);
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
        id: toPublicId("caf", record.id),
        policy_id: toPublicId("pol", policyId),
        fix_type: body.fix_type,
        control_id: body.control_id,
        fixed: result.fixed,
        description: result.description,
        original_yaml: result.original_yaml,
        fixed_yaml: result.fixed_yaml,
        created_at: record.created_at,
      });
    },

    async autoFixAll(request: FastifyRequest, reply: FastifyReply) {
      const body = AutoFixAllRequestSchema.parse(request.body);
      const tenantId = request.tenantId;
      const policyId = body.policy_id.startsWith("pol_") ? stripPrefix(body.policy_id) : body.policy_id;

      // Get all frameworks or specific one
      const frameworks = body.framework_code
        ? [await repo.getFrameworkByCode(body.framework_code)].filter(Boolean)
        : await repo.listFrameworks();

      let currentYaml = body.definition_yaml;
      const appliedFixes: Array<{
        fix_type: string;
        control_id: string;
        fixed: boolean;
        description: string;
      }> = [];

      for (const framework of frameworks) {
        if (!framework) continue;

        const validator = validatorRegistry.get(framework.code);
        if (!validator) continue;

        const controls = await repo.getControlsByFramework(framework.id);
        const controlConfigs: ControlConfig[] = controls.map((c) => ({
          control_id: c.control_id,
          title: c.title,
          description: c.description ?? undefined,
          severity: c.severity as ControlConfig["severity"],
          category: c.category,
          check_config: c.check_config,
          auto_fix_config: c.auto_fix_config,
          remediation: c.remediation ?? undefined,
        }));

        let policy: PolicyDefinition;
        try {
          policy = YAML.parse(currentYaml) as PolicyDefinition;
        } catch {
          throw badRequest("Invalid YAML in definition_yaml");
        }

        const result = validator.validate(policy, controlConfigs);

        // Apply fixes for failed controls that are auto-fixable
        for (const finding of result.findings) {
          if (finding.status === "fail" && finding.auto_fixable && finding.fix_type) {
            const fix = fixRegistry.get(finding.fix_type);
            if (!fix) continue;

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
        policy_id: toPublicId("pol", policyId),
        original_yaml: body.definition_yaml,
        fixed_yaml: currentYaml,
        fixes_applied: appliedFixes,
        total_fixes: appliedFixes.length,
      });
    },
  };
}
