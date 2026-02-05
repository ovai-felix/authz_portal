"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSimulationHandlers = createSimulationHandlers;
const simulation_service_1 = require("../services/simulation.service");
const simulation_schemas_1 = require("../schemas/simulation.schemas");
const common_middleware_1 = require("@idme/common-middleware");
function createSimulationHandlers(repo, auditEmitter, config) {
    const simulationService = new simulation_service_1.SimulationService(config);
    return {
        async simulate(request, reply) {
            const body = simulation_schemas_1.SimulateRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            let policyYaml = body.policy_yaml;
            if (!policyYaml && body.policy_id) {
                const policyId = body.policy_id.startsWith("pol_")
                    ? (0, common_middleware_1.stripPrefix)(body.policy_id)
                    : body.policy_id;
                const policy = await repo.findById(tenantId, policyId);
                if (!policy || !policy.current_version_detail) {
                    throw (0, common_middleware_1.notFound)(`Policy '${body.policy_id}' not found`);
                }
                policyYaml = policy.current_version_detail.definition_yaml;
            }
            if (!policyYaml) {
                throw (0, common_middleware_1.badRequest)("No policy YAML available for simulation");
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
        async impactAnalysis(request, reply) {
            const body = simulation_schemas_1.ImpactAnalysisRequestSchema.parse(request.body);
            const tenantId = request.tenantId;
            const policyId = body.policy_id.startsWith("pol_")
                ? (0, common_middleware_1.stripPrefix)(body.policy_id)
                : body.policy_id;
            const policy = await repo.findById(tenantId, policyId);
            if (!policy || !policy.current_version_detail) {
                throw (0, common_middleware_1.notFound)(`Policy '${body.policy_id}' not found`);
            }
            const currentYaml = policy.current_version_detail.definition_yaml;
            const result = await simulationService.impactAnalysis(currentYaml, body.proposed_yaml, body.scenarios);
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
