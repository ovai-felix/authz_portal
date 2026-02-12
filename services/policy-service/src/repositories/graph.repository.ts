import { Pool } from "pg";
import { withTenant, decodeCursor, encodeCursor } from "@idme/common-middleware";
import { CreateNode, CreateEdge, GraphQuery } from "../schemas/graph.schemas";

export interface GraphNodeRow {
  id: string;
  tenant_id: string;
  node_type: string;
  name: string;
  urn: string | null;
  attributes: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface GraphEdgeRow {
  id: string;
  tenant_id: string;
  source_node_id: string;
  target_node_id: string;
  edge_type: string;
  policy_id: string | null;
  priority: number;
  conditions: Record<string, unknown>;
  valid_from: Date | null;
  valid_until: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface SubgraphResult {
  nodes: GraphNodeRow[];
  edges: GraphEdgeRow[];
}

export interface PaginatedNodes {
  data: GraphNodeRow[];
  next_cursor?: string;
  has_more: boolean;
}

export class GraphRepository {
  constructor(private pool: Pool) {}

  async createNode(tenantId: string, input: CreateNode): Promise<GraphNodeRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<GraphNodeRow>(
        `INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [tenantId, input.node_type, input.name, input.urn ?? null, JSON.stringify(input.attributes ?? {})]
      );
      return result.rows[0];
    });
  }

  async getNode(tenantId: string, nodeId: string): Promise<GraphNodeRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<GraphNodeRow>(
        `SELECT * FROM authz.graph_nodes WHERE id = $1`,
        [nodeId]
      );
      return result.rows[0] ?? null;
    });
  }

  async listNodes(
    tenantId: string,
    opts: { node_type?: string; cursor?: string; size?: number }
  ): Promise<PaginatedNodes> {
    return withTenant(this.pool, tenantId, async (client) => {
      const conditions: string[] = [];
      const values: unknown[] = [];
      let idx = 1;

      if (opts.node_type) {
        conditions.push(`node_type = $${idx++}`);
        values.push(opts.node_type);
      }

      const size = opts.size ?? 25;
      const fetchSize = size + 1;

      if (opts.cursor) {
        const decoded = decodeCursor(opts.cursor);
        const [cursorTime, cursorId] = decoded.split("|");
        conditions.push(`(created_at, id) < ($${idx++}::timestamptz, $${idx++}::uuid)`);
        values.push(cursorTime, cursorId);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      values.push(fetchSize);

      const result = await client.query<GraphNodeRow>(
        `SELECT * FROM authz.graph_nodes ${where} ORDER BY created_at DESC, id DESC LIMIT $${idx}`,
        values
      );

      const hasMore = result.rows.length > size;
      const data = hasMore ? result.rows.slice(0, size) : result.rows;
      const nextCursor = hasMore && data.length > 0
        ? encodeCursor(`${data[data.length - 1].created_at.toISOString()}|${data[data.length - 1].id}`)
        : undefined;

      return { data, next_cursor: nextCursor, has_more: hasMore };
    });
  }

  async deleteNode(tenantId: string, nodeId: string): Promise<boolean> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query(`DELETE FROM authz.graph_nodes WHERE id = $1`, [nodeId]);
      return (result.rowCount ?? 0) > 0;
    });
  }

  async createEdge(tenantId: string, input: CreateEdge): Promise<GraphEdgeRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const policyId = input.policy_id?.startsWith("pol_") ? input.policy_id.slice(4) : input.policy_id;
      const result = await client.query<GraphEdgeRow>(
        `INSERT INTO authz.graph_edges
         (tenant_id, source_node_id, target_node_id, edge_type, policy_id, priority, conditions, valid_from, valid_until)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          tenantId,
          input.source_node_id,
          input.target_node_id,
          input.edge_type,
          policyId ?? null,
          input.priority,
          JSON.stringify(input.conditions ?? {}),
          input.valid_from ?? null,
          input.valid_until ?? null,
        ]
      );
      return result.rows[0];
    });
  }

  async getEdge(tenantId: string, edgeId: string): Promise<GraphEdgeRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<GraphEdgeRow>(
        `SELECT * FROM authz.graph_edges WHERE id = $1`,
        [edgeId]
      );
      return result.rows[0] ?? null;
    });
  }

  async deleteEdge(tenantId: string, edgeId: string): Promise<boolean> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query(`DELETE FROM authz.graph_edges WHERE id = $1`, [edgeId]);
      return (result.rowCount ?? 0) > 0;
    });
  }

  async getSubgraph(tenantId: string, query: GraphQuery): Promise<SubgraphResult> {
    return withTenant(this.pool, tenantId, async (client) => {
      const edgeFilter = query.edge_types && query.edge_types.length > 0
        ? `AND e.edge_type = ANY($3)`
        : "";
      const values: unknown[] = [query.start_node_id, query.max_depth];
      if (query.edge_types && query.edge_types.length > 0) values.push(query.edge_types);

      const directionJoin = query.direction === "inbound"
        ? `e.target_node_id = t.id`
        : query.direction === "both"
        ? `(e.source_node_id = t.id OR e.target_node_id = t.id)`
        : `e.source_node_id = t.id`;

      const nextNode = query.direction === "inbound"
        ? `e.source_node_id`
        : query.direction === "both"
        ? `CASE WHEN e.source_node_id = t.id THEN e.target_node_id ELSE e.source_node_id END`
        : `e.target_node_id`;

      const edgesResult = await client.query<GraphEdgeRow>(
        `WITH RECURSIVE traversal AS (
           SELECT $1::uuid AS id, 0 AS depth
           UNION
           SELECT ${nextNode}, t.depth + 1
           FROM traversal t
           JOIN authz.graph_edges e ON ${directionJoin} ${edgeFilter}
           WHERE t.depth < $2
         )
         SELECT DISTINCT e.* FROM authz.graph_edges e
         JOIN traversal t1 ON e.source_node_id = t1.id
         JOIN traversal t2 ON e.target_node_id = t2.id`,
        values
      );

      const nodeIds = new Set<string>();
      for (const edge of edgesResult.rows) {
        nodeIds.add(edge.source_node_id);
        nodeIds.add(edge.target_node_id);
      }
      nodeIds.add(query.start_node_id);

      const nodesResult = nodeIds.size > 0
        ? await client.query<GraphNodeRow>(
            `SELECT * FROM authz.graph_nodes WHERE id = ANY($1)`,
            [Array.from(nodeIds)]
          )
        : { rows: [] };

      return { nodes: nodesResult.rows, edges: edgesResult.rows };
    });
  }

  async findPath(
    tenantId: string,
    sourceId: string,
    targetId: string,
    maxDepth: number = 5
  ): Promise<GraphNodeRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<{ path: string[] }>(
        `WITH RECURSIVE path_search AS (
           SELECT ARRAY[$1::uuid] AS path, $1::uuid AS current_id, 0 AS depth
           UNION ALL
           SELECT ps.path || e.target_node_id, e.target_node_id, ps.depth + 1
           FROM path_search ps
           JOIN authz.graph_edges e ON e.source_node_id = ps.current_id
           WHERE ps.depth < $3
             AND NOT e.target_node_id = ANY(ps.path)
         )
         SELECT path FROM path_search WHERE current_id = $2
         ORDER BY depth LIMIT 1`,
        [sourceId, targetId, maxDepth]
      );

      if (result.rows.length === 0) return [];

      const nodeIds = result.rows[0].path;
      const nodesResult = await client.query<GraphNodeRow>(
        `SELECT * FROM authz.graph_nodes WHERE id = ANY($1)`,
        [nodeIds]
      );

      const nodeMap = new Map(nodesResult.rows.map((n) => [n.id, n]));
      return nodeIds.map((id) => nodeMap.get(id)!).filter(Boolean);
    });
  }
}
