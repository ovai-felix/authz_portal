import { AppConfig } from "../config";

interface Permission {
  resource: string;
  action: string;
}

interface ABACCondition {
  attribute_source: string;
  attribute_key: string;
  operator: string;
  value: unknown;
}

interface ABACPolicy {
  name: string;
  priority: number;
  effect: string;
  resource_pattern: string;
  action_pattern: string;
  conditions: ABACCondition[];
}

interface SimulationScenario {
  name: string;
  resource: string;
  action: string;
  attributes?: Record<string, string>;
  expected_allowed?: boolean;
}

interface TraceStep {
  phase: string;
  allowed: boolean;
  reason: string;
  duration_us?: number;
}

interface SimulationResult {
  name: string;
  allowed: boolean;
  reason: string;
  trace: TraceStep[];
  matches_expected?: boolean;
  duration_ms: number;
}

interface EngineSimulateResponse {
  results: SimulationResult[];
}

interface ParsedPolicy {
  permissions: Permission[];
  abac_policies: ABACPolicy[];
}

export class SimulationService {
  constructor(private config: AppConfig) {}

  async simulate(
    policyYaml: string,
    scenarios: SimulationScenario[]
  ): Promise<SimulationResult[]> {
    const parsed = this.parsePolicyYaml(policyYaml);

    const response = await fetch(`${this.config.AUTHZ_ENGINE_URL}/v1/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        permissions: parsed.permissions,
        abac_policies: parsed.abac_policies,
        scenarios,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Simulation engine error: ${response.status} ${text}`);
    }

    const data = (await response.json()) as EngineSimulateResponse;
    return data.results;
  }

  async impactAnalysis(
    currentYaml: string,
    proposedYaml: string,
    scenarios: SimulationScenario[]
  ): Promise<{
    before: SimulationResult[];
    after: SimulationResult[];
    changes: Array<{
      scenario: string;
      before_allowed: boolean;
      after_allowed: boolean;
      changed: boolean;
    }>;
  }> {
    const [beforeResults, afterResults] = await Promise.all([
      this.simulate(currentYaml, scenarios),
      this.simulate(proposedYaml, scenarios),
    ]);

    const changes = scenarios.map((scenario, i) => ({
      scenario: scenario.name,
      before_allowed: beforeResults[i]?.allowed ?? false,
      after_allowed: afterResults[i]?.allowed ?? false,
      changed: (beforeResults[i]?.allowed ?? false) !== (afterResults[i]?.allowed ?? false),
    }));

    return { before: beforeResults, after: afterResults, changes };
  }

  private parsePolicyYaml(yaml: string): ParsedPolicy {
    // Simple YAML parsing for policy structure
    // Extracts permissions and ABAC policies from policy YAML
    const permissions: Permission[] = [];
    const abacPolicies: ABACPolicy[] = [];

    try {
      // Attempt to parse as JSON first (for structured input)
      const parsed = JSON.parse(yaml);
      if (parsed.permissions) {
        for (const p of parsed.permissions) {
          permissions.push({ resource: p.resource, action: p.action });
        }
      }
      if (parsed.abac_policies) {
        for (const ap of parsed.abac_policies) {
          abacPolicies.push({
            name: ap.name || "unnamed",
            priority: ap.priority || 0,
            effect: ap.effect || "allow",
            resource_pattern: ap.resource_pattern || "*",
            action_pattern: ap.action_pattern || "*",
            conditions: ap.conditions || [],
          });
        }
      }
    } catch {
      // Parse simple YAML-like structure
      // Look for "permissions:" and "abac_policies:" sections
      const lines = yaml.split("\n");
      let section = "";
      let currentPermResource = "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed === "permissions:") {
          section = "permissions";
          continue;
        }
        if (trimmed === "abac_policies:") {
          section = "abac";
          continue;
        }

        if (section === "permissions") {
          const resourceMatch = trimmed.match(/^-\s*resource:\s*(.+)/);
          if (resourceMatch) {
            currentPermResource = resourceMatch[1].trim().replace(/["']/g, "");
          }
          const actionMatch = trimmed.match(/^action:\s*(.+)/);
          if (actionMatch && currentPermResource) {
            permissions.push({
              resource: currentPermResource,
              action: actionMatch[1].trim().replace(/["']/g, ""),
            });
            currentPermResource = "";
          }
        }
      }
    }

    // Default permission if none parsed
    if (permissions.length === 0) {
      permissions.push({ resource: "*", action: "*" });
    }

    return { permissions, abac_policies: abacPolicies };
  }
}
