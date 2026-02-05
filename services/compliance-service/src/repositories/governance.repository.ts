import { Pool } from "pg";
import { withTenant, decodeCursor, encodeCursor } from "@idme/common-middleware";

export interface RetentionPolicyRow {
  id: string;
  tenant_id: string;
  entity_type: string;
  retention_days: number;
  archive_after_days: number | null;
  delete_after_archive: boolean;
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface DataClassificationRow {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  classification: string;
  tagged_by: string | null;
  created_at: Date;
}

export interface AuditDocumentRow {
  id: string;
  tenant_id: string;
  title: string;
  document_type: string;
  framework_code: string | null;
  content: Record<string, unknown>;
  generated_by: string | null;
  created_at: Date;
}

export interface PaginatedResult<T> {
  data: T[];
  next_cursor?: string;
  has_more: boolean;
}

export class GovernanceRepository {
  constructor(private pool: Pool) {}

  // --- Retention Policies ---
  async listRetentionPolicies(tenantId: string): Promise<RetentionPolicyRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<RetentionPolicyRow>(
        `SELECT * FROM authz.data_retention_policies ORDER BY entity_type`
      );
      return result.rows;
    });
  }

  async createRetentionPolicy(
    tenantId: string,
    input: {
      entity_type: string;
      retention_days: number;
      archive_after_days?: number;
      delete_after_archive: boolean;
      metadata?: Record<string, unknown>;
      created_by?: string;
    }
  ): Promise<RetentionPolicyRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<RetentionPolicyRow>(
        `INSERT INTO authz.data_retention_policies
         (tenant_id, entity_type, retention_days, archive_after_days, delete_after_archive, metadata, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (tenant_id, entity_type) DO UPDATE SET
           retention_days = EXCLUDED.retention_days,
           archive_after_days = EXCLUDED.archive_after_days,
           delete_after_archive = EXCLUDED.delete_after_archive,
           metadata = EXCLUDED.metadata,
           updated_at = NOW()
         RETURNING *`,
        [
          tenantId,
          input.entity_type,
          input.retention_days,
          input.archive_after_days ?? null,
          input.delete_after_archive,
          JSON.stringify(input.metadata || {}),
          input.created_by ?? null,
        ]
      );
      return result.rows[0];
    });
  }

  async updateRetentionPolicy(
    tenantId: string,
    id: string,
    input: {
      retention_days?: number;
      archive_after_days?: number;
      delete_after_archive?: boolean;
      metadata?: Record<string, unknown>;
    }
  ): Promise<RetentionPolicyRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const sets: string[] = [];
      const values: unknown[] = [];
      let paramIdx = 1;

      if (input.retention_days !== undefined) {
        sets.push(`retention_days = $${paramIdx++}`);
        values.push(input.retention_days);
      }
      if (input.archive_after_days !== undefined) {
        sets.push(`archive_after_days = $${paramIdx++}`);
        values.push(input.archive_after_days);
      }
      if (input.delete_after_archive !== undefined) {
        sets.push(`delete_after_archive = $${paramIdx++}`);
        values.push(input.delete_after_archive);
      }
      if (input.metadata !== undefined) {
        sets.push(`metadata = $${paramIdx++}`);
        values.push(JSON.stringify(input.metadata));
      }

      if (sets.length === 0) return null;

      values.push(id);
      const result = await client.query<RetentionPolicyRow>(
        `UPDATE authz.data_retention_policies SET ${sets.join(", ")}, updated_at = NOW()
         WHERE id = $${paramIdx}
         RETURNING *`,
        values
      );
      return result.rows[0] ?? null;
    });
  }

  // --- Data Classifications ---
  async listDataClassifications(
    tenantId: string,
    opts?: { entity_type?: string; classification?: string }
  ): Promise<DataClassificationRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      const conditions: string[] = [];
      const values: unknown[] = [];
      let paramIdx = 1;

      if (opts?.entity_type) {
        conditions.push(`entity_type = $${paramIdx++}`);
        values.push(opts.entity_type);
      }
      if (opts?.classification) {
        conditions.push(`classification = $${paramIdx++}`);
        values.push(opts.classification);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const result = await client.query<DataClassificationRow>(
        `SELECT * FROM authz.data_classification_tags ${whereClause} ORDER BY created_at DESC LIMIT 500`,
        values
      );
      return result.rows;
    });
  }

  async createDataClassification(
    tenantId: string,
    input: {
      entity_type: string;
      entity_id: string;
      classification: string;
      tagged_by?: string;
    }
  ): Promise<DataClassificationRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<DataClassificationRow>(
        `INSERT INTO authz.data_classification_tags
         (tenant_id, entity_type, entity_id, classification, tagged_by)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (tenant_id, entity_type, entity_id) DO UPDATE SET
           classification = EXCLUDED.classification,
           tagged_by = EXCLUDED.tagged_by
         RETURNING *`,
        [tenantId, input.entity_type, input.entity_id, input.classification, input.tagged_by ?? null]
      );
      return result.rows[0];
    });
  }

  async deleteDataClassification(
    tenantId: string,
    entityType: string,
    entityId: string
  ): Promise<boolean> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query(
        `DELETE FROM authz.data_classification_tags
         WHERE entity_type = $1 AND entity_id = $2`,
        [entityType, entityId]
      );
      return (result.rowCount ?? 0) > 0;
    });
  }

  // --- Audit Documents ---
  async createAuditDocument(
    tenantId: string,
    input: {
      title: string;
      document_type: string;
      framework_code?: string;
      content: Record<string, unknown>;
      generated_by?: string;
    }
  ): Promise<AuditDocumentRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<AuditDocumentRow>(
        `INSERT INTO authz.audit_documents
         (tenant_id, title, document_type, framework_code, content, generated_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          tenantId,
          input.title,
          input.document_type,
          input.framework_code ?? null,
          JSON.stringify(input.content),
          input.generated_by ?? null,
        ]
      );
      return result.rows[0];
    });
  }

  async listAuditDocuments(
    tenantId: string,
    opts: { cursor?: string; size?: number }
  ): Promise<PaginatedResult<AuditDocumentRow>> {
    return withTenant(this.pool, tenantId, async (client) => {
      const size = opts.size ?? 25;
      const fetchSize = size + 1;
      const conditions: string[] = [];
      const values: unknown[] = [];
      let paramIdx = 1;

      if (opts.cursor) {
        const decoded = decodeCursor(opts.cursor);
        const [cursorTime, cursorId] = decoded.split("|");
        conditions.push(`(created_at, id) < ($${paramIdx++}::timestamptz, $${paramIdx++}::uuid)`);
        values.push(cursorTime, cursorId);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      values.push(fetchSize);

      const result = await client.query<AuditDocumentRow>(
        `SELECT * FROM authz.audit_documents ${whereClause}
         ORDER BY created_at DESC, id DESC
         LIMIT $${paramIdx}`,
        values
      );

      const hasMore = result.rows.length > size;
      const data = hasMore ? result.rows.slice(0, size) : result.rows;
      const nextCursor =
        hasMore && data.length > 0
          ? encodeCursor(`${data[data.length - 1].created_at.toISOString()}|${data[data.length - 1].id}`)
          : undefined;

      return { data, next_cursor: nextCursor, has_more: hasMore };
    });
  }
}
