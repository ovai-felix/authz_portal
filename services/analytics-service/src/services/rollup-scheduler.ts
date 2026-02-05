import { Pool } from "pg";
import { AnalyticsRepository } from "../repositories/analytics.repository";

export class RollupScheduler {
  private hourlyInterval: ReturnType<typeof setInterval> | null = null;
  private dailyInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private pool: Pool,
    private repo: AnalyticsRepository
  ) {}

  start(): void {
    // Hourly rollup every hour
    this.hourlyInterval = setInterval(() => {
      this.computeHourlyRollups().catch((err) =>
        console.error("Hourly rollup error:", err)
      );
    }, 60 * 60 * 1000);

    // Daily rollup every 24 hours
    this.dailyInterval = setInterval(() => {
      this.computeDailyRollups().catch((err) =>
        console.error("Daily rollup error:", err)
      );
    }, 24 * 60 * 60 * 1000);

    // Run initial rollup after brief delay
    setTimeout(() => {
      this.computeHourlyRollups().catch(() => {});
    }, 10000);
  }

  stop(): void {
    if (this.hourlyInterval) clearInterval(this.hourlyInterval);
    if (this.dailyInterval) clearInterval(this.dailyInterval);
  }

  async computeHourlyRollups(): Promise<void> {
    const client = await this.pool.connect();
    try {
      const hourAgo = new Date();
      hourAgo.setHours(hourAgo.getHours() - 1);
      hourAgo.setMinutes(0, 0, 0);

      const result = await client.query<{
        tenant_id: string;
        metric_name: string;
        sum_val: number;
        count_val: number;
        min_val: number;
        max_val: number;
        avg_val: number;
      }>(
        `SELECT
           tenant_id,
           metric_name,
           SUM(metric_value) AS sum_val,
           COUNT(*) AS count_val,
           MIN(metric_value) AS min_val,
           MAX(metric_value) AS max_val,
           AVG(metric_value) AS avg_val
         FROM authz.analytics_metrics
         WHERE bucket_start >= $1 AND bucket_start < $1 + INTERVAL '1 hour'
         GROUP BY tenant_id, metric_name`,
        [hourAgo]
      );

      for (const row of result.rows) {
        await this.repo.createRollup(row.tenant_id, {
          metric_name: row.metric_name,
          dimensions: {},
          rollup_period: "hourly",
          period_start: hourAgo,
          sum_value: row.sum_val,
          count_value: row.count_val,
          min_value: row.min_val,
          max_value: row.max_val,
          avg_value: row.avg_val,
          p95_value: null,
        });
      }
    } finally {
      client.release();
    }
  }

  async computeDailyRollups(): Promise<void> {
    const client = await this.pool.connect();
    try {
      const dayAgo = new Date();
      dayAgo.setDate(dayAgo.getDate() - 1);
      dayAgo.setHours(0, 0, 0, 0);

      const result = await client.query<{
        tenant_id: string;
        metric_name: string;
        sum_val: number;
        count_val: number;
        min_val: number;
        max_val: number;
        avg_val: number;
      }>(
        `SELECT
           tenant_id,
           metric_name,
           SUM(sum_value) AS sum_val,
           SUM(count_value) AS count_val,
           MIN(min_value) AS min_val,
           MAX(max_value) AS max_val,
           AVG(avg_value) AS avg_val
         FROM authz.analytics_rollups
         WHERE rollup_period = 'hourly'
           AND period_start >= $1 AND period_start < $1 + INTERVAL '1 day'
         GROUP BY tenant_id, metric_name`,
        [dayAgo]
      );

      for (const row of result.rows) {
        await this.repo.createRollup(row.tenant_id, {
          metric_name: row.metric_name,
          dimensions: {},
          rollup_period: "daily",
          period_start: dayAgo,
          sum_value: row.sum_val,
          count_value: row.count_val,
          min_value: row.min_val,
          max_value: row.max_val,
          avg_value: row.avg_val,
          p95_value: null,
        });
      }
    } finally {
      client.release();
    }
  }
}
