import { FastifyRequest, FastifyReply } from "fastify";
import { PolicyRepository } from "../repositories/policy.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { SimulationService } from "../services/simulation.service";
import { AppConfig } from "../config";
import {
  SimulateRequestSchema,
  ImpactAnalysisRequestSchema,
} from "../schemas/simulation.schemas";
import { notFound, badRequest, stripPrefix } from "@idme/common-middleware";

export function createSimulationHandlers(
  repo: PolicyRepository,
  auditEmitter: AuditEmitter,
  config: AppConfig
) {
  const simulationService = new SimulationService(config);

  return {
    async simulate(request: FastifyRequest, reply: FastifyReply) {
      const body = SimulateRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      let policyYaml = body.policy_yaml;

      if (!policyYaml && body.policy_id) {
        const policyId = body.policy_id.startsWith("pol_")
          ? stripPrefix(body.policy_id)
          : body.policy_id;
        const policy = await repo.findById(tenantId, policyId);
        if (!policy || !policy.current_version_detail) {
          throw notFound(`Policy '${body.policy_id}' not found`);
        }
        policyYaml = policy.current_version_detail.definition_yaml;
      }

      if (!policyYaml) {
        throw badRequest("No policy YAML available for simulation");
      }

      const results = await simulationService.simulate(policyYaml, body.scenarios);

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "simulation",
        entity_id: "",
        event_type: "simulation.run",
        payload: { scenarios_count: body.scenarios.length },
      });

      return reply.send({ results });
    },

    async impactAnalysis(request: FastifyRequest, reply: FastifyReply) {
      const body = ImpactAnalysisRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const policyId = body.policy_id.startsWith("pol_")
        ? stripPrefix(body.policy_id)
        : body.policy_id;
      const policy = await repo.findById(tenantId, policyId);
      if (!policy || !policy.current_version_detail) {
        throw notFound(`Policy '${body.policy_id}' not found`);
      }

      const currentYaml = policy.current_version_detail.definition_yaml;
      const result = await simulationService.impactAnalysis(
        currentYaml,
        body.proposed_yaml,
        body.scenarios
      );

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "simulation",
        entity_id: policyId,
        event_type: "simulation.impact_analysis",
        payload: {
          scenarios_count: body.scenarios.length,
          changes_count: result.changes.filter((c) => c.changed).length,
        },
      });

      return reply.send(result);
    },
  };
}
