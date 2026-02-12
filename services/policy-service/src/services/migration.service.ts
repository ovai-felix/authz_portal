import { Pool } from "pg";
import { withTenant, generateId, buildUrn } from "@idme/common-middleware";

interface MigrationResult {
  policies_processed: number;
  graph_nodes_created: number;
  graph_edges_created: number;
  catalog_entries_created: number;
  errors: string[];
}

/**
 * MigrationService converts existing policies into graph nodes/edges
 * and registers them in the policy catalog.
 */
export class MigrationService {
  constructor(
    private pool: Pool,
    private complianceServiceUrl: string
  ) {}

  /**
   * Migrate all active policies to graph representation and catalog.
   */
  async migrateAll(tenantId: string): Promise<MigrationResult> {
    const result: MigrationResult = {
      policies_processed: 0,
      graph_nodes_created: 0,
      graph_edges_created: 0,
      catalog_entries_created: 0,
      errors: [],
    };

    const policies = await this.getActivePolicies(tenantId);

    for (const policy of policies) {
      try {
        const graphResult = await this.migrateToGraph(tenantId, policy);
        result.graph_nodes_created += graphResult.nodes;
        result.graph_edges_created += graphResult.edges;

        await this.registerInCatalog(tenantId, policy);
        result.catalog_entries_created++;

        result.policies_processed++;
      } catch (err) {
        result.errors.push(`Policy ${policy.id}: ${String(err)}`);
      }
    }

    return result;
  }

  /**
   * Convert a single policy to graph nodes and edges.
   */
  async migrateToGraph(
    tenantId: string,
    policy: { id: string; name: string; definition_yaml: string; urn?: string | null }
  ): Promise<{ nodes: number; edges: number }> {
    let nodesCreated = 0;
    let edgesCreated = 0;

    await withTenant(this.pool, tenantId, async (client) => {
      // Parse the YAML to extract resources, actions, and conditions
      // For migration, we create generic nodes for the policy's resource/action pairs
      const policyUrn = policy.urn ?? buildUrn(tenantId, "internal", "policy", policy.id);

      // Create a principal group node for the policy
      const principalNodeId = generateId("gn");
      await client.query(
        `INSERT INTO authz.graph_nodes (id, tenant_id, node_type, name, urn, attributes)
         VALUES ($1, $2, 'group', $3, $4, $5)
         ON CONFLICT DO NOTHING`,
        [
          principalNodeId,
          tenantId,
          `${policy.name} Principals`,
          `${policyUrn}:principals`,
          JSON.stringify({ source_policy: policy.id }),
        ]
      );
      nodesCreated++;

      // Create a resource node
      const resourceNodeId = generateId("gn");
      await client.query(
        `INSERT INTO authz.graph_nodes (id, tenant_id, node_type, name, urn, attributes)
         VALUES ($1, $2, 'resource', $3, $4, $5)
         ON CONFLICT DO NOTHING`,
        [
          resourceNodeId,
          tenantId,
          `${policy.name} Resources`,
          `${policyUrn}:resources`,
          JSON.stringify({ source_policy: policy.id }),
        ]
      );
      nodesCreated++;

      // Create a "permits" edge from principals to resources
      const edgeId = generateId("ge");
      await client.query(
        `INSERT INTO authz.graph_edges (id, tenant_id, source_node_id, target_node_id, edge_type, policy_id, priority)
         VALUES ($1, $2, $3, $4, 'permits', $5, 10)
         ON CONFLICT DO NOTHING`,
        [edgeId, tenantId, principalNodeId, resourceNodeId, policy.id]
      );
      edgesCreated++;
    });

    return { nodes: nodesCreated, edges: edgesCreated };
  }

  /**
   * Register a policy in the compliance catalog.
   */
  async registerInCatalog(
    tenantId: string,
    policy: { id: string; name: string; urn?: string | null; domain?: string | null }
  ): Promise<void> {
    const policyUrn = policy.urn ?? buildUrn(tenantId, "internal", "policy", policy.id);
    const domain = policy.domain ?? "internal";

    try {
      await fetch(`${this.complianceServiceUrl}/authz/v2/compliance/catalog`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-authz-tenant-id": tenantId,
        },
        body: JSON.stringify({
          policy_urn: policyUrn,
          name: policy.name,
          domain,
          compliance_tags: [],
        }),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      // If catalog registration fails, continue (not fatal)
    }
  }

  private async getActivePolicies(tenantId: string): Promise<
    Array<{ id: string; name: string; definition_yaml: string; urn: string | null; domain: string | null }>
  > {
    const result = await withTenant(this.pool, tenantId, async (client) => {
      return client.query(
        `SELECT id, name, definition_yaml, urn, domain
         FROM authz.policies
         WHERE status = 'active'
         ORDER BY created_at`
      );
    });
    return result.rows;
  }
}
