"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SimulationService = void 0;
class SimulationService {
    config;
    constructor(config) {
        this.config = config;
    }
    async simulate(policyYaml, scenarios) {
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
        const data = (await response.json());
        return data.results;
    }
    async impactAnalysis(currentYaml, proposedYaml, scenarios) {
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
    parsePolicyYaml(yaml) {
        // Simple YAML parsing for policy structure
        // Extracts permissions and ABAC policies from policy YAML
        const permissions = [];
        const abacPolicies = [];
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
        }
        catch {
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
exports.SimulationService = SimulationService;
