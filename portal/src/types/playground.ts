export interface PlaygroundScenario {
  name: string;
  resource: string;
  action: string;
  attributes?: Record<string, string>;
  expected_allowed?: boolean;
}

export interface TraceStep {
  phase: "rbac" | "abac" | "final";
  allowed: boolean;
  reason: string;
  duration_us?: number;
}

export interface SimulationResult {
  name: string;
  allowed: boolean;
  reason: string;
  trace: TraceStep[];
  matches_expected?: boolean;
  duration_ms: number;
}

export interface SimulateResponse {
  results: SimulationResult[];
}

export interface ImpactAnalysisResponse {
  before: SimulationResult[];
  after: SimulationResult[];
  changes: Array<{
    scenario: string;
    before_allowed: boolean;
    after_allowed: boolean;
    changed: boolean;
  }>;
}

export interface PlaygroundSession {
  id: string;
  tenant_id: string;
  user_id: string;
  policy_yaml: string;
  scenarios: PlaygroundScenario[];
  results?: SimulationResult[];
  active_tab: string;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export interface PolicyVersionSummary {
  id: string;
  version: number;
  change_notes: string | null;
  hash: string;
  approved_by: string | null;
  approved_at: string | null;
  created_by: string;
  created_at: string;
  revision: number;
}

export interface PolicyVersionDetail extends PolicyVersionSummary {
  definition_yaml: string;
}

export interface DiffResult {
  from_version: number;
  to_version: number;
  structural_changes: Array<{
    path: string;
    type: "added" | "removed" | "changed";
    old_value?: unknown;
    new_value?: unknown;
  }>;
  text_diff: string;
  summary: string;
}

export interface PlaygroundTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  policy_yaml: string;
  scenarios: PlaygroundScenario[];
}

export type PlaygroundTab = "editor" | "tester" | "templates" | "trace" | "export" | "visual";

export interface DebugRequest {
  policy_yaml: string;
  scenario: PlaygroundScenario;
  decision: SimulationResult;
}

export interface DebugResponse {
  explanation: string;
  key_factors: string[];
  suggestions: string[];
}
