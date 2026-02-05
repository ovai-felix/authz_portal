"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnomalyDetector = void 0;
class AnomalyDetector {
    pool;
    redis;
    repo;
    baselineInterval = null;
    Z_SCORE_THRESHOLD = 3.0;
    constructor(pool, redis, repo) {
        this.pool = pool;
        this.redis = redis;
        this.repo = repo;
    }
    startBaselineComputation() {
        // Compute baselines daily
        this.baselineInterval = setInterval(() => {
            this.computeBaselines().catch((err) => console.error("Baseline computation error:", err));
        }, 24 * 60 * 60 * 1000);
        // Initial computation after startup
        setTimeout(() => {
            this.computeBaselines().catch(() => { });
        }, 30000);
    }
    stop() {
        if (this.baselineInterval)
            clearInterval(this.baselineInterval);
    }
    async analyzeEvent(event) {
        const results = [];
        // Check for privilege escalation
        const escalation = await this.detectPrivilegeEscalation(event);
        if (escalation.detected)
            results.push(escalation);
        // Check for abnormal access patterns
        const accessAnomaly = await this.detectAbnormalAccess(event);
        if (accessAnomaly.detected)
            results.push(accessAnomaly);
        // Check for high-risk policy changes
        const policyRisk = await this.detectHighRiskPolicyChange(event);
        if (policyRisk.detected)
            results.push(policyRisk);
        // Create alerts for detected anomalies
        for (const result of results) {
            await this.repo.createAlert(event.tenant_id, {
                alert_type: result.alert_type,
                severity: result.severity,
                title: result.title,
                description: result.description,
                risk_score: result.risk_score,
                metadata: {
                    ...result.metadata,
                    event_type: event.event_type,
                    entity_type: event.entity_type,
                    entity_id: event.entity_id,
                },
            });
        }
        return results;
    }
    async detectPrivilegeEscalation(event) {
        const noDetection = {
            detected: false,
            alert_type: "privilege_escalation",
            severity: "high",
            title: "",
            description: "",
            risk_score: 0,
            metadata: {},
        };
        // Self-assignment detection
        if (event.event_type === "role.assigned") {
            const grantedBy = event.payload.granted_by;
            const userId = event.payload.user_id;
            if (grantedBy && userId && grantedBy === userId) {
                return {
                    detected: true,
                    alert_type: "privilege_escalation",
                    severity: "critical",
                    title: "Self-Role Assignment Detected",
                    description: `User ${userId} assigned a role to themselves`,
                    risk_score: 90,
                    metadata: { granted_by: grantedBy, user_id: userId },
                };
            }
        }
        // Bulk role changes
        if (event.event_type === "role.assigned" || event.event_type === "role.removed") {
            const key = `anomaly:role_changes:${event.tenant_id}`;
            try {
                const count = await this.redis.incr(key);
                await this.redis.expire(key, 300); // 5-minute sliding window
                if (count > 10) {
                    return {
                        detected: true,
                        alert_type: "privilege_escalation",
                        severity: "high",
                        title: "Bulk Role Changes Detected",
                        description: `${count} role changes in 5-minute window`,
                        risk_score: 75,
                        metadata: { change_count: count, window: "5min" },
                    };
                }
            }
            catch {
                // Redis unavailable, skip this check
            }
        }
        return noDetection;
    }
    async detectAbnormalAccess(event) {
        const noDetection = {
            detected: false,
            alert_type: "abnormal_access",
            severity: "medium",
            title: "",
            description: "",
            risk_score: 0,
            metadata: {},
        };
        // Denied request spike detection
        if (event.event_type === "authorization.denied" ||
            event.payload.decision === "deny") {
            const key = `anomaly:denied:${event.tenant_id}`;
            try {
                const count = await this.redis.incr(key);
                await this.redis.expire(key, 300);
                // Check against baseline
                const baseline = await this.repo.getBaseline(event.tenant_id, "denied_requests_5min");
                if (baseline) {
                    const zScore = baseline.stddev_value > 0
                        ? (count - baseline.mean_value) / baseline.stddev_value
                        : 0;
                    if (zScore > this.Z_SCORE_THRESHOLD) {
                        const riskScore = Math.min(100, Math.round(50 + zScore * 10));
                        return {
                            detected: true,
                            alert_type: "abnormal_access",
                            severity: riskScore > 80 ? "critical" : "high",
                            title: "Denied Request Spike Detected",
                            description: `${count} denied requests in 5-minute window (z-score: ${zScore.toFixed(2)}, baseline: ${baseline.mean_value.toFixed(1)} ± ${baseline.stddev_value.toFixed(1)})`,
                            risk_score: riskScore,
                            metadata: {
                                denied_count: count,
                                z_score: zScore,
                                baseline_mean: baseline.mean_value,
                                baseline_stddev: baseline.stddev_value,
                            },
                        };
                    }
                }
                else if (count > 50) {
                    // No baseline yet, use absolute threshold
                    return {
                        detected: true,
                        alert_type: "abnormal_access",
                        severity: "high",
                        title: "High Denied Request Volume",
                        description: `${count} denied requests in 5-minute window (no baseline available)`,
                        risk_score: 65,
                        metadata: { denied_count: count },
                    };
                }
            }
            catch {
                // Redis unavailable, skip
            }
        }
        return noDetection;
    }
    async detectHighRiskPolicyChange(event) {
        const noDetection = {
            detected: false,
            alert_type: "high_risk_policy_change",
            severity: "medium",
            title: "",
            description: "",
            risk_score: 0,
            metadata: {},
        };
        if (!event.event_type.startsWith("policy."))
            return noDetection;
        // MFA removal detection
        if (event.event_type === "policy.version_updated" || event.event_type === "policy.published") {
            const changes = event.payload.changes;
            if (changes?.mfa_removed || changes?.mfa_disabled) {
                return {
                    detected: true,
                    alert_type: "high_risk_policy_change",
                    severity: "critical",
                    title: "MFA Requirement Removed",
                    description: "A policy change removed MFA requirements",
                    risk_score: 95,
                    metadata: { changes },
                };
            }
        }
        // Off-hours changes
        const hour = new Date().getUTCHours();
        if ((hour < 6 || hour > 22) &&
            (event.event_type === "policy.published" || event.event_type === "policy.version_updated")) {
            return {
                detected: true,
                alert_type: "high_risk_policy_change",
                severity: "medium",
                title: "Off-Hours Policy Change",
                description: `Policy change made at ${hour}:00 UTC (outside normal hours)`,
                risk_score: 45,
                metadata: { hour_utc: hour },
            };
        }
        return noDetection;
    }
    async computeBaselines() {
        const client = await this.pool.connect();
        try {
            // Get all tenants
            const tenants = await client.query(`SELECT DISTINCT tenant_id AS id FROM authz.analytics_metrics`);
            for (const tenant of tenants.rows) {
                // Compute baseline for denied requests per 5min bucket
                const deniedStats = await client.query(`SELECT
             AVG(bucket_count) AS mean_val,
             COALESCE(STDDEV(bucket_count), 0) AS stddev_val,
             COUNT(*) AS sample_count
           FROM (
             SELECT COUNT(*) AS bucket_count
             FROM authz.analytics_metrics
             WHERE tenant_id = $1
               AND metric_name = 'request.denied'
               AND bucket_start >= NOW() - INTERVAL '7 days'
             GROUP BY bucket_start
           ) sub`, [tenant.id]);
                if (deniedStats.rows[0]?.sample_count > 0) {
                    await this.repo.upsertBaseline(tenant.id, {
                        metric_name: "denied_requests_5min",
                        mean_value: deniedStats.rows[0].mean_val || 0,
                        stddev_value: deniedStats.rows[0].stddev_val || 0,
                        sample_count: deniedStats.rows[0].sample_count,
                    });
                }
                // Compute baseline for total requests per 5min bucket
                const totalStats = await client.query(`SELECT
             AVG(bucket_count) AS mean_val,
             COALESCE(STDDEV(bucket_count), 0) AS stddev_val,
             COUNT(*) AS sample_count
           FROM (
             SELECT COUNT(*) AS bucket_count
             FROM authz.analytics_metrics
             WHERE tenant_id = $1
               AND metric_name = 'request.total'
               AND bucket_start >= NOW() - INTERVAL '7 days'
             GROUP BY bucket_start
           ) sub`, [tenant.id]);
                if (totalStats.rows[0]?.sample_count > 0) {
                    await this.repo.upsertBaseline(tenant.id, {
                        metric_name: "total_requests_5min",
                        mean_value: totalStats.rows[0].mean_val || 0,
                        stddev_value: totalStats.rows[0].stddev_val || 0,
                        sample_count: totalStats.rows[0].sample_count,
                    });
                }
            }
        }
        finally {
            client.release();
        }
    }
}
exports.AnomalyDetector = AnomalyDetector;
