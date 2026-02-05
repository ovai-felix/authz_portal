import { Pool } from "pg";
import { withTenant } from "@idme/common-middleware";

export interface MetricRow {
  id: string;
  tenant_id: string;
  metric_name: string;
  metric_value: number;
  dimensions: Record<string, unknown>;
  bucket_start: Date;
  bucket_size: string;
  created_at: Date;
}

export interface RollupRow {
  id: string;
  tenant_id: string;
  metric_name: string;
  dimensions: Record<string, unknown>;
  rollup_period: string;
  period_start: Date;
  sum_value: number;
  count_value: number;
  min_value: number | null;
  max_value: number | null;
  avg_value: number | null;
  p95_value: number | null;
  created_at: Date;
}

export class AnalyticsRepository {
  constructor(private pool: Pool) {}

  async insertMetric(
    tenantId: string,
    input: {
      metric_name: string;
      metric_value: number;
      dimensions?: Record<string, unknown>;
      bucket_start?: Date;
      bucket_size?: string;
    }
  ): Promise<MetricRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const bucketStart = input.bucket_start || this.getCurrentBucket();
      const result = await client.query<MetricRow>(
        `INSERT INTO authz.analytics_metrics
         (tenant_id, metric_name, metric_value, dimensions, bucket_start, bucket_size)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          tenantId,
          input.metric_name,
          input.metric_value,
          JSON.stringify(input.dimensions || {}),
          bucketStart,
          input.bucket_size || "5min",
        ]
      );
      return result.rows[0];
    });
  }

  async incrementMetric(
    tenantId: string,
    metricName: string,
    dimensions: Record<string, unknown> = {},
    incrementBy: number = 1
  ): Promise<void> {
    const bucketStart = this.getCurrentBucket();
    await withTenant(this.pool, tenantId, async (client) => {
      await client.query(
        `INSERT INTO authz.analytics_metrics
         (tenant_id, metric_name, metric_value, dimensions, bucket_start, bucket_size)
         VALUES ($1, $2, $3, $4, $5, '5min')
         ON CONFLICT DO NOTHING`,
        [tenantId, metricName, incrementBy, JSON.stringify(dimensions), bucketStart]
      );
    });
  }

  async getMetrics(
    tenantId: string,
    opts: {
      metric_name?: string;
      from?: string;
      to?: string;
      limit?: number;
    }
  ): Promise<MetricRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      const conditions: string[] = [];
      const values: unknown[] = [];
      let paramIdx = 1;

      if (opts.metric_name) {
        conditions.push(`metric_name = $${paramIdx++}`);
        values.push(opts.metric_name);
      }
      if (opts.from) {
        conditions.push(`bucket_start >= $${paramIdx++}::timestamptz`);
        values.push(opts.from);
      }
      if (opts.to) {
        conditions.push(`bucket_start <= $${paramIdx++}::timestamptz`);
        values.push(opts.to);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const limit = opts.limit || 1000;
      values.push(limit);

      const result = await client.query<MetricRow>(
        `SELECT * FROM authz.analytics_metrics ${whereClause}
         ORDER BY bucket_start DESC
         LIMIT $${paramIdx}`,
        values
      );
      return result.rows;
    });
  }

  async createRollup(
    tenantId: string,
    input: {
      metric_name: string;
      dimensions: Record<string, unknown>;
      rollup_period: string;
      period_start: Date;
      sum_value: number;
      count_value: number;
      min_value: number | null;
      max_value: number | null;
      avg_value: number | null;
      p95_value: number | null;
    }
  ): Promise<RollupRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<RollupRow>(
        `INSERT INTO authz.analytics_rollups
         (tenant_id, metric_name, dimensions, rollup_period, period_start,
          sum_value, count_value, min_value, max_value, avg_value, p95_value)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (tenant_id, metric_name, rollup_period, period_start, dimensions) DO UPDATE SET
           sum_value = EXCLUDED.sum_value,
           count_value = EXCLUDED.count_value,
           min_value = EXCLUDED.min_value,
           max_value = EXCLUDED.max_value,
           avg_value = EXCLUDED.avg_value,
           p95_value = EXCLUDED.p95_value
         RETURNING *`,
        [
          tenantId,
          input.metric_name,
          JSON.stringify(input.dimensions),
          input.rollup_period,
          input.period_start,
          input.sum_value,
          input.count_value,
          input.min_value,
          input.max_value,
          input.avg_value,
          input.p95_value,
        ]
      );
      return result.rows[0];
    });
  }

  async getRollups(
    tenantId: string,
    opts: {
      metric_name?: string;
      rollup_period?: string;
      from?: string;
      to?: string;
      limit?: number;
    }
  ): Promise<RollupRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      const conditions: string[] = [];
      const values: unknown[] = [];
      let paramIdx = 1;

      if (opts.metric_name) {
        conditions.push(`metric_name = $${paramIdx++}`);
        values.push(opts.metric_name);
      }
      if (opts.rollup_period) {
        conditions.push(`rollup_period = $${paramIdx++}`);
        values.push(opts.rollup_period);
      }
      if (opts.from) {
        conditions.push(`period_start >= $${paramIdx++}::timestamptz`);
        values.push(opts.from);
      }
      if (opts.to) {
        conditions.push(`period_start <= $${paramIdx++}::timestamptz`);
        values.push(opts.to);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const limit = opts.limit || 500;
      values.push(limit);

      const result = await client.query<RollupRow>(
        `SELECT * FROM authz.analytics_rollups ${whereClause}
         ORDER BY period_start DESC
         LIMIT $${paramIdx}`,
        values
      );
      return result.rows;
    });
  }

  async getExecutiveDashboard(
    tenantId: string,
    period: string = "24h"
  ): Promise<{
    total_requests: number;
    allowed_requests: number;
    denied_requests: number;
    allow_rate: number;
    p95_latency: number;
    availability: number;
    top_denied: Array<{ resource: string; count: number }>;
  }> {
    return withTenant(this.pool, tenantId, async (client) => {
      const interval = period === "7d" ? "7 days" : period === "30d" ? "30 days" : "24 hours";

      // Total requests
      const totalResult = await client.query<{ total: string; allowed: string; denied: string }>(
        `SELECT
           COUNT(*)::text AS total,
           SUM(CASE WHEN metric_name = 'request.allowed' THEN metric_value ELSE 0 END)::text AS allowed,
           SUM(CASE WHEN metric_name = 'request.denied' THEN metric_value ELSE 0 END)::text AS denied
         FROM authz.analytics_metrics
         WHERE metric_name IN ('request.allowed', 'request.denied', 'request.total')
           AND bucket_start >= NOW() - INTERVAL '${interval}'`
      );

      const stats = totalResult.rows[0] || { total: "0", allowed: "0", denied: "0" };
      const total = parseInt(stats.total) || 0;
      const allowed = parseInt(stats.allowed) || 0;
      const denied = parseInt(stats.denied) || 0;

      // P95 latency
      const latencyResult = await client.query<{ p95: number }>(
        `SELECT COALESCE(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY metric_value), 0) AS p95
         FROM authz.analytics_metrics
         WHERE metric_name = 'request.latency_ms'
           AND bucket_start >= NOW() - INTERVAL '${interval}'`
      );
      const p95Latency = latencyResult.rows[0]?.p95 || 0;

      // Top denied resources
      const topDeniedResult = await client.query<{ resource: string; count: number }>(
        `SELECT
           dimensions->>'resource' AS resource,
           SUM(metric_value)::int AS count
         FROM authz.analytics_metrics
         WHERE metric_name = 'request.denied'
           AND bucket_start >= NOW() - INTERVAL '${interval}'
           AND dimensions->>'resource' IS NOT NULL
         GROUP BY dimensions->>'resource'
         ORDER BY count DESC
         LIMIT 10`
      );

      return {
        total_requests: total + allowed + denied,
        allowed_requests: allowed,
        denied_requests: denied,
        allow_rate: total > 0 ? Math.round((allowed / (allowed + denied)) * 100) : 100,
        p95_latency: Math.round(p95Latency * 100) / 100,
        availability: 99.9,
        top_denied: topDeniedResult.rows,
      };
    });
  }

  async getPolicyPerformance(
    tenantId: string,
    period: string = "24h"
  ): Promise<
    Array<{
      policy_id: string;
      policy_name: string;
      eval_count: number;
      avg_latency: number;
      p95_latency: number;
      cache_hit_rate: number;
    }>
  > {
    return withTenant(this.pool, tenantId, async (client) => {
      const interval = period === "7d" ? "7 days" : period === "30d" ? "30 days" : "24 hours";

      const result = await client.query<{
        policy_id: string;
        policy_name: string;
        eval_count: number;
        avg_latency: number;
        p95_latency: number;
        cache_hit_rate: number;
      }>(
        `SELECT
           dimensions->>'policy_id' AS policy_id,
           COALESCE(dimensions->>'policy_name', 'Unknown') AS policy_name,
           COUNT(*)::int AS eval_count,
           ROUND(AVG(metric_value)::numeric, 2)::float AS avg_latency,
           ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY metric_value)::numeric, 2)::float AS p95_latency,
           0::float AS cache_hit_rate
         FROM authz.analytics_metrics
         WHERE metric_name = 'policy.evaluation_ms'
           AND bucket_start >= NOW() - INTERVAL '${interval}'
           AND dimensions->>'policy_id' IS NOT NULL
         GROUP BY dimensions->>'policy_id', dimensions->>'policy_name'
         ORDER BY eval_count DESC
         LIMIT 50`
      );
      return result.rows;
    });
  }

  async getSecurityDashboard(
    tenantId: string,
    period: string = "24h"
  ): Promise<{
    alert_summary: { open: number; acknowledged: number; investigating: number; resolved: number };
    unusual_patterns: Array<{ pattern: string; count: number; last_seen: string }>;
    recent_deployments: Array<{ policy_id: string; deployed_at: string; deployed_by: string }>;
  }> {
    return withTenant(this.pool, tenantId, async (client) => {
      // Alert summary
      const alertResult = await client.query<{ status: string; count: string }>(
        `SELECT status, COUNT(*)::text AS count
         FROM authz.anomaly_alerts
         GROUP BY status`
      );

      const alertSummary = { open: 0, acknowledged: 0, investigating: 0, resolved: 0 };
      for (const row of alertResult.rows) {
        if (row.status in alertSummary) {
          alertSummary[row.status as keyof typeof alertSummary] = parseInt(row.count);
        }
      }

      // Unusual patterns (from denied request spikes)
      const patternsResult = await client.query<{ pattern: string; count: number; last_seen: string }>(
        `SELECT
           alert_type AS pattern,
           COUNT(*)::int AS count,
           MAX(created_at)::text AS last_seen
         FROM authz.anomaly_alerts
         WHERE created_at >= NOW() - INTERVAL '7 days'
         GROUP BY alert_type
         ORDER BY count DESC
         LIMIT 10`
      );

      return {
        alert_summary: alertSummary,
        unusual_patterns: patternsResult.rows,
        recent_deployments: [],
      };
    });
  }

  private getCurrentBucket(): Date {
    const now = new Date();
    const minutes = now.getMinutes();
    const bucket = Math.floor(minutes / 5) * 5;
    now.setMinutes(bucket, 0, 0);
    return now;
  }
}
