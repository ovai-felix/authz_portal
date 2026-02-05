"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImpactAnalysisRequestSchema = exports.SimulateRequestSchema = exports.SimulationScenarioSchema = void 0;
const zod_1 = require("zod");
exports.SimulationScenarioSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(255),
    resource: zod_1.z.string().min(1),
    action: zod_1.z.string().min(1),
    attributes: zod_1.z.record(zod_1.z.string()).optional(),
    expected_allowed: zod_1.z.boolean().optional()
});
exports.SimulateRequestSchema = zod_1.z.object({
    policy_yaml: zod_1.z.string().optional(),
    policy_id: zod_1.z.string().optional(),
    scenarios: zod_1.z.array(exports.SimulationScenarioSchema).min(1).max(100)
}).refine((data) => data.policy_yaml || data.policy_id, { message: "Either policy_yaml or policy_id must be provided" });
exports.ImpactAnalysisRequestSchema = zod_1.z.object({
    policy_id: zod_1.z.string().min(1),
    proposed_yaml: zod_1.z.string().min(1),
    scenarios: zod_1.z.array(exports.SimulationScenarioSchema).min(1).max(100)
});
