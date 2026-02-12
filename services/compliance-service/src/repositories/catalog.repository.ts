import { Pool } from "pg";
import { withTenant, decodeCursor, encodeCursor } from "@idme/common-middleware";

export interface CatalogEntryRow {
  id: string;
  tenant_id: string;
  policy_urn: string;
  name: string;
  domain: string;
  source_engine: string;
  compliance_tags: string[];
  owner_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface GovernanceActionRow {
  id: string;
  tenant_id: string;
  catalog_entry_id: string;
  action_type: string;
  actor_id: string | null;
  comment: string | null;
  metadata: Record<string, unknown>;
  created_at: Date;
}

export interface PolicyConflictRow {
  id: string;
  tenant_id: string;
  policy_a_urn: string;
  policy_b_urn: string;
  conflict_type: string;
  severity: string;
  description: string | null;
  resolved: boolean;
  resolved_at: Date | null;
  resolved_by: string | null;
  created_at: Date;
}

export interface PaginatedCatalog {
  data: CatalogEntryRow[];
  next_cursor?: string;
  has_more: boolean;
}

export class CatalogRepository {
  constructor(private pool: Pool) {}

  async createEntry(
    tenantId: string,
    input: { policy_urn: string; name: string; domain?: string; source_engine?: string; compliance_tags?: string[]; owner_id?: string }
  ): Promise<CatalogEntryRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<CatalogEntryRow>(
        `INSERT INTO authz.policy_catalog (tenant_id, policy_urn, name, domain, source_engine, compliance_tags, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [tenantId, input.policy_urn, input.name, input.domain ?? "internal",
         input.source_engine ?? "policy-service", input.compliance_tags ?? [], input.owner_id ?? null]
      );
      return result.rows[0];
    });
  }

  async getByUrn(tenantId: string, urn: string): Promise<CatalogEntryRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<CatalogEntryRow>(
        `SELECT * FROM authz.policy_catalog WHERE policy_urn = $1`,
        [urn]
      );
      return result.rows[0] ?? null;
    });
  }

  async getById(tenantId: string, id: string): Promise<CatalogEntryRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<CatalogEntryRow>(
        `SELECT * FROM authz.policy_catalog WHERE id = $1`,
        [id]
      );
      return result.rows[0] ?? null;
    });
  }

  async list(
    tenantId: string,
    opts: { domain?: string; cursor?: string; size?: number }
  ): Promise<PaginatedCatalog> {
    return withTenant(this.pool, tenantId, async (client) => {
      const conditions: string[] = [];
      const values: unknown[] = [];
      let idx = 1;

      if (opts.domain) {
        conditions.push(`domain = $${idx++}`);
        values.push(opts.domain);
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

      const result = await client.query<CatalogEntryRow>(
        `SELECT * FROM authz.policy_catalog ${where} ORDER BY created_at DESC, id DESC LIMIT $${idx}`,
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

  // Governance actions
  async addGovernanceAction(
    tenantId: string,
    input: { catalog_entry_id: string; action_type: string; actor_id?: string; comment?: string; metadata?: Record<string, unknown> }
  ): Promise<GovernanceActionRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<GovernanceActionRow>(
        `INSERT INTO authz.governance_actions (tenant_id, catalog_entry_id, action_type, actor_id, comment, metadata)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [tenantId, input.catalog_entry_id, input.action_type,
         input.actor_id ?? null, input.comment ?? null, JSON.stringify(input.metadata ?? {})]
      );
      return result.rows[0];
    });
  }

  async getGovernanceHistory(tenantId: string, catalogEntryId: string): Promise<GovernanceActionRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<GovernanceActionRow>(
        `SELECT * FROM authz.governance_actions WHERE catalog_entry_id = $1 ORDER BY created_at DESC`,
        [catalogEntryId]
      );
      return result.rows;
    });
  }

  // Conflicts
  async createConflict(
    tenantId: string,
    input: { policy_a_urn: string; policy_b_urn: string; conflict_type: string; severity?: string; description?: string }
  ): Promise<PolicyConflictRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<PolicyConflictRow>(
        `INSERT INTO authz.policy_conflicts (tenant_id, policy_a_urn, policy_b_urn, conflict_type, severity, description)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT DO NOTHING
         RETURNING *`,
        [tenantId, input.policy_a_urn, input.policy_b_urn, input.conflict_type,
         input.severity ?? "medium", input.description ?? null]
      );
      return result.rows[0];
    });
  }

  async listConflicts(
    tenantId: string,
    opts: { resolved?: boolean }
  ): Promise<PolicyConflictRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      const conditions: string[] = [];
      const values: unknown[] = [];
      let idx = 1;

      if (opts.resolved !== undefined) {
        conditions.push(`resolved = $${idx++}`);
        values.push(opts.resolved);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const result = await client.query<PolicyConflictRow>(
        `SELECT * FROM authz.policy_conflicts ${where} ORDER BY created_at DESC LIMIT 100`,
        values
      );
      return result.rows;
    });
  }

  async resolveConflict(tenantId: string, conflictId: string, resolvedBy: string): Promise<PolicyConflictRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<PolicyConflictRow>(
        `UPDATE authz.policy_conflicts SET resolved = true, resolved_at = now(), resolved_by = $1
         WHERE id = $2 RETURNING *`,
        [resolvedBy, conflictId]
      );
      return result.rows[0] ?? null;
    });
  }
}
