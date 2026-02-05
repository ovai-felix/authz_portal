import { Pool } from "pg";
import { withTenant, computeHash, decodeCursor, encodeCursor } from "@idme/common-middleware";
import { IngestAuditEvent, QueryAuditEvents } from "../schemas/audit.schemas";

export interface AuditEventRow {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  hash: string;
  prev_hash: string | null;
  created_at: Date;
}

export interface PaginatedAuditEvents {
  data: AuditEventRow[];
  next_cursor?: string;
  has_more: boolean;
}

export class AuditRepository {
  constructor(private pool: Pool) {}

  async insert(event: IngestAuditEvent): Promise<AuditEventRow> {
    return withTenant(this.pool, event.tenant_id, async (client) => {
      // Use advisory lock per tenant to ensure sequential hash chain
      // Hash the tenant UUID to get a bigint lock key
      const lockKeyResult = await client.query<{ lock_key: string }>(
        `SELECT hashtext($1) AS lock_key`,
        [event.tenant_id]
      );
      const lockKey = lockKeyResult.rows[0].lock_key;

      await client.query("BEGIN");

      try {
        // Acquire advisory lock within transaction
        await client.query(
          `SELECT pg_advisory_xact_lock($1)`,
          [lockKey]
        );

        // Get the most recent event's hash for this tenant
        const prevResult = await client.query<{ hash: string }>(
          `SELECT hash FROM authz.audit_events
           WHERE tenant_id = $1
           ORDER BY created_at DESC
           LIMIT 1`,
          [event.tenant_id]
        );
        const prevHash = prevResult.rows.length > 0 ? prevResult.rows[0].hash : null;

        // Compute hash for the new event
        const hashContent = JSON.stringify({
          tenant_id: event.tenant_id,
          entity_type: event.entity_type,
          entity_id: event.entity_id,
          event_type: event.event_type,
          payload: event.payload,
          prev_hash: prevHash
        });
        const hash = computeHash(hashContent);

        // Insert the event
        const result = await client.query<AuditEventRow>(
          `INSERT INTO authz.audit_events (tenant_id, entity_type, entity_id, event_type, payload, hash, prev_hash)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING *`,
          [
            event.tenant_id,
            event.entity_type,
            event.entity_id,
            event.event_type,
            JSON.stringify(event.payload),
            hash,
            prevHash
          ]
        );

        await client.query("COMMIT");
        return result.rows[0];
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    });
  }

  async query(
    tenantId: string,
    params: QueryAuditEvents
  ): Promise<PaginatedAuditEvents> {
    return withTenant(this.pool, tenantId, async (client) => {
      const conditions: string[] = [];
      const values: unknown[] = [];
      let paramIdx = 1;

      if (params.entity_type) {
        conditions.push(`entity_type = $${paramIdx++}`);
        values.push(params.entity_type);
      }
      if (params.entity_id) {
        conditions.push(`entity_id = $${paramIdx++}`);
        values.push(params.entity_id);
      }
      if (params.event_type) {
        conditions.push(`event_type = $${paramIdx++}`);
        values.push(params.event_type);
      }
      if (params.from) {
        conditions.push(`created_at >= $${paramIdx++}::timestamptz`);
        values.push(params.from);
      }
      if (params.to) {
        conditions.push(`created_at <= $${paramIdx++}::timestamptz`);
        values.push(params.to);
      }

      const size = params.size ?? 25;
      const fetchSize = size + 1;

      if (params.cursor) {
        const decoded = decodeCursor(params.cursor);
        const [cursorTime, cursorId] = decoded.split("|");
        conditions.push(`(created_at, id) < ($${paramIdx++}::timestamptz, $${paramIdx++}::uuid)`);
        values.push(cursorTime, cursorId);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      values.push(fetchSize);

      const result = await client.query<AuditEventRow>(
        `SELECT * FROM authz.audit_events
         ${whereClause}
         ORDER BY created_at DESC, id DESC
         LIMIT $${paramIdx}`,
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
}
