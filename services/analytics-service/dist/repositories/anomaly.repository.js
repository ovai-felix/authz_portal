"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnomalyRepository = void 0;
const common_middleware_1 = require("@idme/common-middleware");
class AnomalyRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async createAlert(tenantId, input) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`INSERT INTO authz.anomaly_alerts
         (tenant_id, alert_type, severity, title, description, risk_score, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`, [
                tenantId,
                input.alert_type,
                input.severity,
                input.title,
                input.description,
                input.risk_score,
                JSON.stringify(input.metadata || {}),
            ]);
            return result.rows[0];
        });
    }
    async listAlerts(tenantId, opts) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const size = opts.size ?? 25;
            const fetchSize = size + 1;
            const conditions = [];
            const values = [];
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
                const decoded = (0, common_middleware_1.decodeCursor)(opts.cursor);
                const [cursorTime, cursorId] = decoded.split("|");
                conditions.push(`(created_at, id) < ($${paramIdx++}::timestamptz, $${paramIdx++}::uuid)`);
                values.push(cursorTime, cursorId);
            }
            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
            values.push(fetchSize);
            const result = await client.query(`SELECT * FROM authz.anomaly_alerts ${whereClause}
         ORDER BY created_at DESC, id DESC
         LIMIT $${paramIdx}`, values);
            const hasMore = result.rows.length > size;
            const data = hasMore ? result.rows.slice(0, size) : result.rows;
            const nextCursor = hasMore && data.length > 0
                ? (0, common_middleware_1.encodeCursor)(`${data[data.length - 1].created_at.toISOString()}|${data[data.length - 1].id}`)
                : undefined;
            return { data, next_cursor: nextCursor, has_more: hasMore };
        });
    }
    async getAlert(tenantId, alertId) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`SELECT * FROM authz.anomaly_alerts WHERE id = $1`, [alertId]);
            return result.rows[0] ?? null;
        });
    }
    async acknowledgeAlert(tenantId, alertId, userId) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`UPDATE authz.anomaly_alerts
         SET status = 'acknowledged', acknowledged_by = $1, acknowledged_at = NOW()
         WHERE id = $2 AND status = 'open'
         RETURNING *`, [userId, alertId]);
            return result.rows[0] ?? null;
        });
    }
    async resolveAlert(tenantId, alertId, input) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`UPDATE authz.anomaly_alerts
         SET status = $1, resolved_by = $2, resolved_at = NOW(), resolution_notes = $3
         WHERE id = $4 AND status IN ('open', 'acknowledged', 'investigating')
         RETURNING *`, [input.status, input.resolved_by, input.resolution_notes ?? null, alertId]);
            return result.rows[0] ?? null;
        });
    }
    async getAlertCounts(tenantId) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`SELECT status, COUNT(*)::text AS count FROM authz.anomaly_alerts GROUP BY status`);
            const counts = {};
            for (const row of result.rows) {
                counts[row.status] = parseInt(row.count);
            }
            return counts;
        });
    }
    // Baseline management
    async upsertBaseline(tenantId, input) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`INSERT INTO authz.anomaly_baselines
         (tenant_id, metric_name, dimensions, mean_value, stddev_value, sample_count, computed_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT (tenant_id, metric_name, dimensions) DO UPDATE SET
           mean_value = EXCLUDED.mean_value,
           stddev_value = EXCLUDED.stddev_value,
           sample_count = EXCLUDED.sample_count,
           computed_at = NOW()
         RETURNING *`, [
                tenantId,
                input.metric_name,
                JSON.stringify(input.dimensions || {}),
                input.mean_value,
                input.stddev_value,
                input.sample_count,
            ]);
            return result.rows[0];
        });
    }
    async getBaseline(tenantId, metricName, dimensions = {}) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`SELECT * FROM authz.anomaly_baselines
         WHERE metric_name = $1 AND dimensions = $2`, [metricName, JSON.stringify(dimensions)]);
            return result.rows[0] ?? null;
        });
    }
}
exports.AnomalyRepository = AnomalyRepository;
