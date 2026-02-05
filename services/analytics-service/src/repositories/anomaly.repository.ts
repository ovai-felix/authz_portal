import { Pool } from "pg";
import { withTenant, decodeCursor, encodeCursor } from "@idme/common-middleware";

export interface AnomalyAlertRow {
  id: string;
  tenant_id: string;
  alert_type: string;
  severity: string;
  title: string;
  description: string;
  risk_score: number;
  status: string;
  metadata: Record<string, unknown>;
  acknowledged_by: string | null;
  acknowledged_at: Date | null;
  resolved_by: string | null;
  resolved_at: Date | null;
  resolution_notes: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface BaselineRow {
  id: string;
  tenant_id: string;
  metric_name: string;
  dimensions: Record<string, unknown>;
  mean_value: number;
  stddev_value: number;
  sample_count: number;
  computed_at: Date;
}

export interface PaginatedResult<T> {
  data: T[];
  next_cursor?: string;
  has_more: boolean;
}

export class AnomalyRepository {
  constructor(private pool: Pool) {}

  async createAlert(
    tenantId: string,
    input: {
      alert_type: string;
      severity: string;
      title: string;
      description: string;
      risk_score: number;
      metadata?: Record<string, unknown>;
    }
  ): Promise<AnomalyAlertRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<AnomalyAlertRow>(
        `INSERT INTO authz.anomaly_alerts
         (tenant_id, alert_type, severity, title, description, risk_score, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          tenantId,
          input.alert_type,
          input.severity,
          input.title,
          input.description,
          input.risk_score,
          JSON.stringify(input.metadata || {}),
        ]
      );
      return result.rows[0];
    });
  }

  async listAlerts(
    tenantId: string,
    opts: {
      cursor?: string;
      size?: number;
      status?: string;
      severity?: string;
    }
  ): Promise<PaginatedResult<AnomalyAlertRow>> {
    return withTenant(this.pool, tenantId, async (client) => {
      const size = opts.size ?? 25;
      const fetchSize = size + 1;
      const conditions: string[] = [];
      const values: unknown[] = [];
      let paramIdx = 1;

      if (opts.status) {
        conditions.push(`status = $${paramIdx++}`);
        values.push(opts.status);
      }
      if (opts.severity) {
        conditions.push(`severity = $${paramIdx++}`);
        values.push(opts.severity);
      }
      if (opts.cursor) {
        const decoded = decodeCursor(opts.cursor);
        const [cursorTime, cursorId] = decoded.split("|");
        conditions.push(`(created_at, id) < ($${paramIdx++}::timestamptz, $${paramIdx++}::uuid)`);
        values.push(cursorTime, cursorId);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      values.push(fetchSize);

      const result = await client.query<AnomalyAlertRow>(
        `SELECT * FROM authz.anomaly_alerts ${whereClause}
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

  async getAlert(tenantId: string, alertId: string): Promise<AnomalyAlertRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<AnomalyAlertRow>(
        `SELECT * FROM authz.anomaly_alerts WHERE id = $1`,
        [alertId]
      );
      return result.rows[0] ?? null;
    });
  }

  async acknowledgeAlert(tenantId: string, alertId: string, userId: string): Promise<AnomalyAlertRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<AnomalyAlertRow>(
        `UPDATE authz.anomaly_alerts
         SET status = 'acknowledged', acknowledged_by = $1, acknowledged_at = NOW()
         WHERE id = $2 AND status = 'open'
         RETURNING *`,
        [userId, alertId]
      );
      return result.rows[0] ?? null;
    });
  }

  async resolveAlert(
    tenantId: string,
    alertId: string,
    input: { resolved_by: string; status: string; resolution_notes?: string }
  ): Promise<AnomalyAlertRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<AnomalyAlertRow>(
        `UPDATE authz.anomaly_alerts
         SET status = $1, resolved_by = $2, resolved_at = NOW(), resolution_notes = $3
         WHERE id = $4 AND status IN ('open', 'acknowledged', 'investigating')
         RETURNING *`,
        [input.status, input.resolved_by, input.resolution_notes ?? null, alertId]
      );
      return result.rows[0] ?? null;
    });
  }

  async getAlertCounts(tenantId: string): Promise<Record<string, number>> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<{ status: string; count: string }>(
        `SELECT status, COUNT(*)::text AS count FROM authz.anomaly_alerts GROUP BY status`
      );
      const counts: Record<string, number> = {};
      for (const row of result.rows) {
        counts[row.status] = parseInt(row.count);
      }
      return counts;
    });
  }

  // Baseline management
  async upsertBaseline(
    tenantId: string,
    input: {
      metric_name: string;
      dimensions?: Record<string, unknown>;
      mean_value: number;
      stddev_value: number;
      sample_count: number;
    }
  ): Promise<BaselineRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<BaselineRow>(
        `INSERT INTO authz.anomaly_baselines
         (tenant_id, metric_name, dimensions, mean_value, stddev_value, sample_count, computed_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT (tenant_id, metric_name, dimensions) DO UPDATE SET
           mean_value = EXCLUDED.mean_value,
           stddev_value = EXCLUDED.stddev_value,
           sample_count = EXCLUDED.sample_count,
           computed_at = NOW()
         RETURNING *`,
        [
          tenantId,
          input.metric_name,
          JSON.stringify(input.dimensions || {}),
          input.mean_value,
          input.stddev_value,
          input.sample_count,
        ]
      );
      return result.rows[0];
    });
  }

  async getBaseline(
    tenantId: string,
    metricName: string,
    dimensions: Record<string, unknown> = {}
  ): Promise<BaselineRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<BaselineRow>(
        `SELECT * FROM authz.anomaly_baselines
         WHERE metric_name = $1 AND dimensions = $2`,
        [metricName, JSON.stringify(dimensions)]
      );
      return result.rows[0] ?? null;
    });
  }
}
