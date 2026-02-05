import { z } from "zod";

export const SimulationScenarioSchema = z.object({
  name: z.string().min(1).max(255),
  resource: z.string().min(1),
  action: z.string().min(1),
  attributes: z.record(z.string()).optional(),
  expected_allowed: z.boolean().optional()
});

export const SimulateRequestSchema = z.object({
  policy_yaml: z.string().optional(),
  policy_id: z.string().optional(),
  scenarios: z.array(SimulationScenarioSchema).min(1).max(100)
}).refine(
  (data) => data.policy_yaml || data.policy_id,
  { message: "Either policy_yaml or policy_id must be provided" }
);

export type SimulateRequest = z.infer<typeof SimulateRequestSchema>;

export const ImpactAnalysisRequestSchema = z.object({
  policy_id: z.string().min(1),
  proposed_yaml: z.string().min(1),
  scenarios: z.array(SimulationScenarioSchema).min(1).max(100)
});

export type ImpactAnalysisRequest = z.infer<typeof ImpactAnalysisRequestSchema>;
