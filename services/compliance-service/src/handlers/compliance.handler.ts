import { FastifyRequest, FastifyReply } from "fastify";
import { ComplianceRepository } from "../repositories/compliance.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { ValidatorRegistry } from "../validators/registry";
import { ScoringEngine } from "../services/scoring-engine";
import { PolicyDefinition, ControlConfig } from "../validators/base-validator";
import {
  ValidateRequestSchema,
  ValidateAllRequestSchema,
  ListValidationsQuerySchema,
  ValidationIdParamSchema,
  ScoreQuerySchema,
  ScoreHistoryQuerySchema,
} from "../schemas/compliance.schemas";
import { notFound, badRequest, toPublicId, stripPrefix, parsePaginationParams } from "@idme/common-middleware";
import YAML from "yaml";

function parseYaml(yamlStr: string): PolicyDefinition {
  try {
    return YAML.parse(yamlStr) as PolicyDefinition;
  } catch {
    throw badRequest("Invalid YAML in definition_yaml");
  }
}

function stripPolicyPrefix(id: string): string {
  return id.startsWith("pol_") ? stripPrefix(id) : id;
}

export function createComplianceHandlers(
  repo: ComplianceRepository,
  auditEmitter: AuditEmitter,
  validatorRegistry: ValidatorRegistry,
  scoringEngine: ScoringEngine
) {
  return {
    async listFrameworks(_request: FastifyRequest, reply: FastifyReply) {
      const frameworks = await repo.listFrameworks();
      return reply.send({
        data: frameworks.map((f) => ({
          id: f.id,
          code: f.code,
          name: f.name,
          version: f.version,
          description: f.description,
          category: f.category,
        })),
      });
    },

    async validate(request: FastifyRequest, reply: FastifyReply) {
      const body = ValidateRequestSchema.parse(request.body);
      const tenantId = request.tenantId;
      const policyId = stripPolicyPrefix(body.policy_id);

      const framework = await repo.getFrameworkByCode(body.framework_code);
      if (!framework) {
        throw notFound(`Framework '${body.framework_code}' not found`);
      }

      const validator = validatorRegistry.get(body.framework_code);
      if (!validator) {
        throw badRequest(`No validator for framework '${body.framework_code}'`);
      }

      const policy = parseYaml(body.definition_yaml);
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

      const result = validator.validate(policy, controlConfigs);
      const { score, compliant } = scoringEngine.compute(result.findings);

      const validation = await repo.createValidation(tenantId, {
        policy_id: policyId,
        framework_id: framework.id,
        score,
        compliant,
        total_controls: result.total,
        passed_controls: result.passed,
        failed_controls: result.failed,
        definition_yaml: body.definition_yaml,
        validated_by: body.validated_by,
      });

      await repo.createFindings(tenantId, validation.id, result.findings);
      await repo.recordScoreHistory(tenantId, framework.id, policyId, score, compliant);

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "compliance_validation",
        entity_id: validation.id,
        event_type: "compliance.validated",
        payload: {
          policy_id: policyId,
          framework_code: body.framework_code,
          score,
          compliant,
          passed: result.passed,
          failed: result.failed,
        },
      });

      return reply.status(201).send({
        id: toPublicId("cv", validation.id),
        policy_id: toPublicId("pol", policyId),
        framework_code: body.framework_code,
        framework_name: framework.name,
        score,
        compliant,
        total_controls: result.total,
        passed_controls: result.passed,
        failed_controls: result.failed,
        findings: result.findings,
        created_at: validation.created_at,
      });
    },

    async validateAll(request: FastifyRequest, reply: FastifyReply) {
      const body = ValidateAllRequestSchema.parse(request.body);
      const tenantId = request.tenantId;
      const policyId = stripPolicyPrefix(body.policy_id);
      const policy = parseYaml(body.definition_yaml);

      const frameworks = await repo.listFrameworks();
      const results = [];

      for (const framework of frameworks) {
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

        const result = validator.validate(policy, controlConfigs);
        const { score, compliant } = scoringEngine.compute(result.findings);

        const validation = await repo.createValidation(tenantId, {
          policy_id: policyId,
          framework_id: framework.id,
          score,
          compliant,
          total_controls: result.total,
          passed_controls: result.passed,
          failed_controls: result.failed,
          definition_yaml: body.definition_yaml,
          validated_by: body.validated_by,
        });

        await repo.createFindings(tenantId, validation.id, result.findings);
        await repo.recordScoreHistory(tenantId, framework.id, policyId, score, compliant);

        results.push({
          id: toPublicId("cv", validation.id),
          framework_code: framework.code,
          framework_name: framework.name,
          score,
          compliant,
          total_controls: result.total,
          passed_controls: result.passed,
          failed_controls: result.failed,
          findings_summary: {
            critical: result.findings.filter((f) => f.severity === "critical" && f.status === "fail").length,
            high: result.findings.filter((f) => f.severity === "high" && f.status === "fail").length,
            medium: result.findings.filter((f) => f.severity === "medium" && f.status === "fail").length,
            low: result.findings.filter((f) => f.severity === "low" && f.status === "fail").length,
          },
        });
      }

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "compliance_validation",
        entity_id: policyId,
        event_type: "compliance.validated_all",
        payload: {
          policy_id: policyId,
          frameworks: results.map((r) => ({
            code: r.framework_code,
            score: r.score,
            compliant: r.compliant,
          })),
        },
      });

      return reply.status(201).send({
        policy_id: toPublicId("pol", policyId),
        results,
      });
    },

    async listValidations(request: FastifyRequest, reply: FastifyReply) {
      const query = ListValidationsQuerySchema.parse(request.query);
      const tenantId = request.tenantId;
      const { cursor, size } = parsePaginationParams({ cursor: query.cursor, size: query.size });

      const result = await repo.listValidations(tenantId, {
        cursor,
        size,
        policy_id: query.policy_id,
        framework_code: query.framework_code,
      });

      return reply.send({
        data: result.data.map((v) => ({
          id: toPublicId("cv", v.id),
          policy_id: toPublicId("pol", v.policy_id),
          framework_code: v.framework_code,
          framework_name: v.framework_name,
          score: v.score,
          compliant: v.compliant,
          total_controls: v.total_controls,
          passed_controls: v.passed_controls,
          failed_controls: v.failed_controls,
          created_at: v.created_at,
        })),
        pagination: {
          next_cursor: result.next_cursor,
          has_more: result.has_more,
          size: result.data.length,
        },
      });
    },

    async getValidation(request: FastifyRequest, reply: FastifyReply) {
      const { validationId: rawId } = ValidationIdParamSchema.parse(request.params);
      const validationId = rawId.startsWith("cv_") ? stripPrefix(rawId) : rawId;
      const tenantId = request.tenantId;

      const validation = await repo.getValidation(tenantId, validationId);
      if (!validation) {
        throw notFound(`Validation '${rawId}' not found`);
      }

      const findings = await repo.getFindings(tenantId, validationId);

      return reply.send({
        id: toPublicId("cv", validation.id),
        policy_id: toPublicId("pol", validation.policy_id),
        framework_code: validation.framework_code,
        framework_name: validation.framework_name,
        score: validation.score,
        compliant: validation.compliant,
        total_controls: validation.total_controls,
        passed_controls: validation.passed_controls,
        failed_controls: validation.failed_controls,
        definition_yaml: validation.definition_yaml,
        findings: findings.map((f) => ({
          id: toPublicId("cf", f.id),
          control_id: f.control_id,
          control_title: f.control_title,
          severity: f.severity,
          status: f.status,
          message: f.message,
          remediation: f.remediation,
          auto_fixable: f.auto_fixable,
          fix_type: f.fix_type,
        })),
        created_at: validation.created_at,
      });
    },

    async getScores(request: FastifyRequest, reply: FastifyReply) {
      const query = ScoreQuerySchema.parse(request.query);
      const tenantId = request.tenantId;

      const scores = await repo.getAggregateScores(tenantId, {
        policy_id: query.policy_id,
        framework_code: query.framework_code,
      });

      return reply.send({
        data: scores.map((s) => ({
          framework_code: s.framework_code,
          framework_name: s.framework_name,
          latest_score: s.latest_score,
          compliant: s.compliant,
          last_validated: s.last_validated,
          validation_count: s.validation_count,
        })),
      });
    },

    async getScoreHistory(request: FastifyRequest, reply: FastifyReply) {
      const query = ScoreHistoryQuerySchema.parse(request.query);
      const tenantId = request.tenantId;

      const history = await repo.getScoreHistory(tenantId, {
        policy_id: query.policy_id,
        framework_code: query.framework_code,
        days: query.days,
      });

      return reply.send({ data: history });
    },
  };
}
