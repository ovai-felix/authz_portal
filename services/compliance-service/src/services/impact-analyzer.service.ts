import { Pool } from "pg";
import { withTenant } from "@idme/common-middleware";
import { CatalogRepository } from "../repositories/catalog.repository";

export interface ImpactAssessment {
  policy_urn: string;
  affected_policies: string[];
  conflict_count: number;
  affected_domains: string[];
  risk_level: "low" | "medium" | "high" | "critical";
}

/**
 * ImpactAnalyzer evaluates the cross-policy impact of changing or removing
 * a specific policy in the catalog.
 */
export class ImpactAnalyzer {
  constructor(
    private pool: Pool,
    private catalogRepo: CatalogRepository
  ) {}

  async analyze(tenantId: string, policyUrn: string): Promise<ImpactAssessment> {
    // Get all conflicts involving this policy
    const conflicts = await this.catalogRepo.listConflicts(tenantId, { resolved: false });
    const relatedConflicts = conflicts.filter(
      (c) => c.policy_a_urn === policyUrn || c.policy_b_urn === policyUrn
    );

    const affectedUrns = new Set<string>();
    for (const c of relatedConflicts) {
      affectedUrns.add(c.policy_a_urn === policyUrn ? c.policy_b_urn : c.policy_a_urn);
    }

    // Determine affected domains
    const catalog = await this.catalogRepo.list(tenantId, { size: 100 });
    const affectedDomains = new Set<string>();
    for (const entry of catalog.data) {
      if (affectedUrns.has(entry.policy_urn)) {
        affectedDomains.add(entry.domain);
      }
    }

    // Calculate risk level
    let riskLevel: ImpactAssessment["risk_level"] = "low";
    if (relatedConflicts.some((c) => c.severity === "critical")) riskLevel = "critical";
    else if (relatedConflicts.some((c) => c.severity === "high")) riskLevel = "high";
    else if (relatedConflicts.length > 2) riskLevel = "medium";

    return {
      policy_urn: policyUrn,
      affected_policies: Array.from(affectedUrns),
      conflict_count: relatedConflicts.length,
      affected_domains: Array.from(affectedDomains),
      risk_level: riskLevel,
    };
  }
}
