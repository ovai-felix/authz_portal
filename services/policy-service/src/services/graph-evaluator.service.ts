import { Pool } from "pg";
import { withTenant } from "@idme/common-middleware";

export interface GraphCheckResult {
  allowed: boolean;
  reason: string;
  path: string[];
  evaluated_edges: number;
  evaluation_ms: number;
}

/**
 * GraphEvaluator performs authorization checks by traversing the policy graph.
 * It looks for "permits" or "denies" edges between a principal and a resource
 * for the specified action, respecting group membership (member_of) and
 * containment (contains) relationships.
 */
export class GraphEvaluator {
  constructor(private pool: Pool) {}

  async check(
    tenantId: string,
    principalId: string,
    resourceId: string,
    action: string
  ): Promise<GraphCheckResult> {
    const start = performance.now();

    return withTenant(this.pool, tenantId, async (client) => {
      // Find all groups/orgs the principal is a (transitive) member of
      const principalGroupsResult = await client.query<{ id: string }>(
        `WITH RECURSIVE membership AS (
           SELECT $1::uuid AS id, 0 AS depth
           UNION
           SELECT e.target_node_id, m.depth + 1
           FROM membership m
           JOIN authz.graph_edges e ON e.source_node_id = m.id
           WHERE e.edge_type IN ('member_of', 'inherits')
             AND m.depth < 5
         )
         SELECT DISTINCT id FROM membership`,
        [principalId]
      );
      const principalIds = principalGroupsResult.rows.map((r) => r.id);

      // Find all containers the resource is (transitively) contained in
      const resourceContainersResult = await client.query<{ id: string }>(
        `WITH RECURSIVE containment AS (
           SELECT $1::uuid AS id, 0 AS depth
           UNION
           SELECT e.target_node_id, c.depth + 1
           FROM containment c
           JOIN authz.graph_edges e ON e.source_node_id = c.id
           WHERE e.edge_type = 'contains'
             AND c.depth < 5
         )
         SELECT DISTINCT id FROM containment`,
        [resourceId]
      );
      const resourceIds = resourceContainersResult.rows.map((r) => r.id);

      // Find action nodes matching the action name
      const actionNodesResult = await client.query<{ id: string }>(
        `SELECT id FROM authz.graph_nodes WHERE node_type = 'action' AND name = $1`,
        [action]
      );
      const actionIds = actionNodesResult.rows.map((r) => r.id);

      // Check for deny edges first (deny-overrides)
      const denyResult = await client.query<{ id: string; source_node_id: string; target_node_id: string }>(
        `SELECT e.id, e.source_node_id, e.target_node_id FROM authz.graph_edges e
         WHERE e.edge_type = 'denies'
           AND e.source_node_id = ANY($1)
           AND (e.target_node_id = ANY($2) OR e.target_node_id = ANY($3))
           AND (e.valid_from IS NULL OR e.valid_from <= now())
           AND (e.valid_until IS NULL OR e.valid_until > now())
         ORDER BY e.priority DESC
         LIMIT 1`,
        [principalIds, resourceIds, actionIds]
      );

      const evaluatedEdges = principalIds.length + resourceIds.length;
      const evaluationMs = performance.now() - start;

      if (denyResult.rows.length > 0) {
        return {
          allowed: false,
          reason: "Denied by graph edge",
          path: [principalId, denyResult.rows[0].id, resourceId],
          evaluated_edges: evaluatedEdges,
          evaluation_ms: evaluationMs,
        };
      }

      // Check for permit edges
      const permitResult = await client.query<{ id: string; source_node_id: string; target_node_id: string }>(
        `SELECT e.id, e.source_node_id, e.target_node_id FROM authz.graph_edges e
         WHERE e.edge_type = 'permits'
           AND e.source_node_id = ANY($1)
           AND (e.target_node_id = ANY($2) OR e.target_node_id = ANY($3))
           AND (e.valid_from IS NULL OR e.valid_from <= now())
           AND (e.valid_until IS NULL OR e.valid_until > now())
         ORDER BY e.priority DESC
         LIMIT 1`,
        [principalIds, resourceIds, actionIds]
      );

      const finalMs = performance.now() - start;

      if (permitResult.rows.length > 0) {
        return {
          allowed: true,
          reason: "Permitted by graph edge",
          path: [principalId, permitResult.rows[0].id, resourceId],
          evaluated_edges: evaluatedEdges + 1,
          evaluation_ms: finalMs,
        };
      }

      return {
        allowed: false,
        reason: "No matching permit edge found",
        path: [],
        evaluated_edges: evaluatedEdges,
        evaluation_ms: finalMs,
      };
    });
  }
}
