import { Pool } from "pg";
import { withTenant } from "@idme/common-middleware";
import { CatalogRepository } from "../repositories/catalog.repository";

interface ConflictCandidate {
  policy_a_urn: string;
  policy_b_urn: string;
  conflict_type: "overlap" | "contradiction" | "shadow" | "escalation";
  severity: "low" | "medium" | "high" | "critical";
  description: string;
}

/**
 * ConflictDetector analyzes policy pairs in the catalog for potential conflicts.
 * It fetches policy definitions from the policy service and compares them.
 */
export class ConflictDetector {
  constructor(
    private pool: Pool,
    private catalogRepo: CatalogRepository,
    private policyServiceUrl: string
  ) {}

  async detectConflicts(tenantId: string): Promise<ConflictCandidate[]> {
    const catalog = await this.catalogRepo.list(tenantId, { size: 100 });
    const conflicts: ConflictCandidate[] = [];

    // Pairwise comparison for policies in the same domain
    for (let i = 0; i < catalog.data.length; i++) {
      for (let j = i + 1; j < catalog.data.length; j++) {
        const a = catalog.data[i];
        const b = catalog.data[j];

        // Only compare policies in the same or overlapping domains
        if (a.domain !== b.domain && a.domain !== "cross" && b.domain !== "cross") continue;

        // Fetch policy definitions to compare resources/actions
        const [defA, defB] = await Promise.all([
          this.fetchPolicyDefinition(tenantId, a.policy_urn),
          this.fetchPolicyDefinition(tenantId, b.policy_urn),
        ]);

        if (!defA || !defB) continue;

        const detected = this.compareDefinitions(a.policy_urn, b.policy_urn, defA, defB);
        conflicts.push(...detected);
      }
    }

    // Persist any new conflicts
    for (const c of conflicts) {
      await this.catalogRepo.createConflict(tenantId, c);
    }

    return conflicts;
  }

  private compareDefinitions(
    urnA: string,
    urnB: string,
    defA: Record<string, unknown>,
    defB: Record<string, unknown>
  ): ConflictCandidate[] {
    const results: ConflictCandidate[] = [];

    const resourcesA = this.extractResources(defA);
    const resourcesB = this.extractResources(defB);
    const overlap = resourcesA.filter((r) => resourcesB.includes(r));

    if (overlap.length > 0) {
      const effectA = this.extractEffect(defA);
      const effectB = this.extractEffect(defB);

      if (effectA && effectB && effectA !== effectB) {
        results.push({
          policy_a_urn: urnA,
          policy_b_urn: urnB,
          conflict_type: "contradiction",
          severity: "high",
          description: `Policies have contradictory effects (${effectA} vs ${effectB}) on overlapping resources: ${overlap.join(", ")}`,
        });
      } else if (effectA === effectB) {
        results.push({
          policy_a_urn: urnA,
          policy_b_urn: urnB,
          conflict_type: "overlap",
          severity: "low",
          description: `Policies have overlapping resources: ${overlap.join(", ")}`,
        });
      }
    }

    return results;
  }

  private extractResources(def: Record<string, unknown>): string[] {
    const rules = (def as any)?.rules;
    if (!Array.isArray(rules)) return [];
    return rules
      .filter((r: any) => r?.resource)
      .map((r: any) => String(r.resource));
  }

  private extractEffect(def: Record<string, unknown>): string | null {
    const rules = (def as any)?.rules;
    if (!Array.isArray(rules) || rules.length === 0) return null;
    return rules[0]?.effect ?? null;
  }

  private async fetchPolicyDefinition(
    tenantId: string,
    urn: string
  ): Promise<Record<string, unknown> | null> {
    try {
      const res = await fetch(`${this.policyServiceUrl}/authz/v2/policies?urn=${encodeURIComponent(urn)}`, {
        headers: { "x-authz-tenant-id": tenantId },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;
      const body = await res.json();
      if (body.data?.[0]?.current_version_detail?.definition_yaml) {
        // Parse YAML definition (treated as JSON-compatible for simplicity)
        return { raw: body.data[0].current_version_detail.definition_yaml };
      }
      return null;
    } catch {
      return null;
    }
  }
}
