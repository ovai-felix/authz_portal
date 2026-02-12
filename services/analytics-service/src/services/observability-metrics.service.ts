import { Pool } from "pg";
import { withTenant } from "@idme/common-middleware";

export interface ObservabilityMetrics {
  /** Proposal 1: Policy Evaluation Consistency Rate */
  consistency_rate: {
    rate_percent: number;
    total_evaluations: number;
    consistent_evaluations: number;
    shadow_comparisons: number;
    period: string;
  };

  /** Proposal 2: Authorization Observability Coverage */
  observability_coverage: {
    coverage_percent: number;
    total_endpoints: number;
    instrumented_endpoints: number;
    decision_events_24h: number;
    unique_resources_observed: number;
  };

  /** Proposal 3: Voluntary Adoption Rate */
  adoption_rate: {
    rate_percent: number;
    total_services: number;
    integrated_services: number;
    sdk_versions: Record<string, number>;
    template_usage_count: number;
    playground_sessions_7d: number;
  };

  /** Summary dashboard data */
  summary: {
    total_decisions_24h: number;
    avg_latency_ms: number;
    p95_latency_ms: number;
    deny_rate_percent: number;
    active_policies: number;
    shadow_policies: number;
    graph_nodes: number;
    catalog_entries: number;
  };

  /** Timeline data for charting */
  decision_heatmap: Array<{
    hour: string;
    allow_count: number;
    deny_count: number;
  }>;
}

export class ObservabilityMetricsService {
  constructor(private pool: Pool) {}

  async getMetrics(tenantId: string, period: string = "24h"): Promise<ObservabilityMetrics> {
    const interval = period === "7d" ? "7 days" : period === "30d" ? "30 days" : "24 hours";

    const [consistency, coverage, adoption, summary, heatmap] = await Promise.all([
      this.getConsistencyRate(tenantId, interval),
      this.getObservabilityCoverage(tenantId, interval),
      this.getAdoptionRate(tenantId),
      this.getSummary(tenantId, interval),
      this.getDecisionHeatmap(tenantId, interval),
    ]);

    return {
      consistency_rate: { ...consistency, period },
      observability_coverage: coverage,
      adoption_rate: adoption,
      summary,
      decision_heatmap: heatmap,
    };
  }

  private async getConsistencyRate(tenantId: string, interval: string) {
    return withTenant(this.pool, tenantId, async (client) => {
      // Consistency = decisions that matched between active and shadow evaluation
      const result = await client.query<{
        total: string;
        consistent: string;
        shadow_count: string;
      }>(
        `SELECT
           COUNT(*)::text AS total,
           SUM(CASE WHEN metric_name = 'decision.consistent' THEN metric_value ELSE 0 END)::text AS consistent,
           SUM(CASE WHEN metric_name = 'shadow.comparison' THEN metric_value ELSE 0 END)::text AS shadow_count
         FROM authz.analytics_metrics
         WHERE metric_name IN ('decision.total', 'decision.consistent', 'shadow.comparison')
           AND bucket_start >= NOW() - INTERVAL '${interval}'`
      );

      const row = result.rows[0] ?? { total: "0", consistent: "0", shadow_count: "0" };
      const total = parseInt(row.total) || 1;
      const consistent = parseInt(row.consistent) || total;
      const shadow = parseInt(row.shadow_count) || 0;

      return {
        rate_percent: Math.round((consistent / total) * 100),
        total_evaluations: total,
        consistent_evaluations: consistent,
        shadow_comparisons: shadow,
      };
    });
  }

  private async getObservabilityCoverage(tenantId: string, interval: string) {
    return withTenant(this.pool, tenantId, async (client) => {
      // Count decision events and unique resources
      const decisionResult = await client.query<{
        event_count: string;
        unique_resources: string;
      }>(
        `SELECT
           COUNT(*)::text AS event_count,
           COUNT(DISTINCT resource_urn)::text AS unique_resources
         FROM authz.decision_events
         WHERE created_at >= NOW() - INTERVAL '${interval}'`
      );

      const row = decisionResult.rows[0] ?? { event_count: "0", unique_resources: "0" };
      const eventCount = parseInt(row.event_count) || 0;
      const uniqueResources = parseInt(row.unique_resources) || 0;

      // Estimate total endpoints from unique metric dimensions
      const endpointResult = await client.query<{ total: string; instrumented: string }>(
        `SELECT
           COUNT(DISTINCT dimensions->>'endpoint')::text AS total,
           COUNT(DISTINCT CASE WHEN metric_name = 'decision.total' THEN dimensions->>'endpoint' END)::text AS instrumented
         FROM authz.analytics_metrics
         WHERE bucket_start >= NOW() - INTERVAL '${interval}'
           AND dimensions->>'endpoint' IS NOT NULL`
      );

      const ep = endpointResult.rows[0] ?? { total: "1", instrumented: "0" };
      const totalEndpoints = parseInt(ep.total) || 1;
      const instrumentedEndpoints = parseInt(ep.instrumented) || 0;

      return {
        coverage_percent: Math.round((instrumentedEndpoints / totalEndpoints) * 100),
        total_endpoints: totalEndpoints,
        instrumented_endpoints: instrumentedEndpoints,
        decision_events_24h: eventCount,
        unique_resources_observed: uniqueResources,
      };
    });
  }

  private async getAdoptionRate(tenantId: string) {
    return withTenant(this.pool, tenantId, async (client) => {
      // SDK usage from decision events caller_type
      const sdkResult = await client.query<{ sdk_version: string; count: string }>(
        `SELECT
           COALESCE(sdk_version, 'unknown') AS sdk_version,
           COUNT(*)::text AS count
         FROM authz.decision_events
         WHERE sdk_version IS NOT NULL
           AND created_at >= NOW() - INTERVAL '30 days'
         GROUP BY sdk_version`
      );

      const sdkVersions: Record<string, number> = {};
      let integratedServices = 0;
      for (const row of sdkResult.rows) {
        sdkVersions[row.sdk_version] = parseInt(row.count);
        integratedServices++;
      }

      // Template usage
      const templateResult = await client.query<{ total_usage: string }>(
        `SELECT COALESCE(SUM(usage_count), 0)::text AS total_usage
         FROM authz.policy_templates`
      );

      // Playground sessions
      const playgroundResult = await client.query<{ sessions: string }>(
        `SELECT COUNT(*)::text AS sessions
         FROM authz.analytics_metrics
         WHERE metric_name = 'playground.session'
           AND bucket_start >= NOW() - INTERVAL '7 days'`
      );

      const totalServices = Math.max(integratedServices, 1);
      const templateUsage = parseInt(templateResult.rows[0]?.total_usage ?? "0");
      const playgroundSessions = parseInt(playgroundResult.rows[0]?.sessions ?? "0");

      return {
        rate_percent: Math.round((integratedServices / totalServices) * 100),
        total_services: totalServices,
        integrated_services: integratedServices,
        sdk_versions: sdkVersions,
        template_usage_count: templateUsage,
        playground_sessions_7d: playgroundSessions,
      };
    });
  }

  private async getSummary(tenantId: string, interval: string) {
    return withTenant(this.pool, tenantId, async (client) => {
      // Decision stats
      const decisionResult = await client.query<{
        total: string;
        denials: string;
        avg_ms: string;
        p95_ms: string;
      }>(
        `SELECT
           COUNT(*)::text AS total,
           SUM(CASE WHEN decision = 'deny' THEN 1 ELSE 0 END)::text AS denials,
           ROUND(AVG(evaluation_ms)::numeric, 2)::text AS avg_ms,
           ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY evaluation_ms)::numeric, 2)::text AS p95_ms
         FROM authz.decision_events
         WHERE created_at >= NOW() - INTERVAL '${interval}'`
      );

      const d = decisionResult.rows[0] ?? { total: "0", denials: "0", avg_ms: "0", p95_ms: "0" };
      const totalDecisions = parseInt(d.total) || 0;
      const denials = parseInt(d.denials) || 0;

      // Active + shadow policies
      const policyResult = await client.query<{ status: string; count: string }>(
        `SELECT status, COUNT(*)::text AS count
         FROM authz.policies
         WHERE status IN ('active', 'shadow')
         GROUP BY status`
      );

      let activePolicies = 0;
      let shadowPolicies = 0;
      for (const row of policyResult.rows) {
        if (row.status === "active") activePolicies = parseInt(row.count);
        if (row.status === "shadow") shadowPolicies = parseInt(row.count);
      }

      // Graph nodes
      const graphResult = await client.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM authz.graph_nodes`
      );
      const graphNodes = parseInt(graphResult.rows[0]?.count ?? "0");

      // Catalog entries
      const catalogResult = await client.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM authz.policy_catalog`
      );
      const catalogEntries = parseInt(catalogResult.rows[0]?.count ?? "0");

      return {
        total_decisions_24h: totalDecisions,
        avg_latency_ms: parseFloat(d.avg_ms) || 0,
        p95_latency_ms: parseFloat(d.p95_ms) || 0,
        deny_rate_percent: totalDecisions > 0 ? Math.round((denials / totalDecisions) * 100) : 0,
        active_policies: activePolicies,
        shadow_policies: shadowPolicies,
        graph_nodes: graphNodes,
        catalog_entries: catalogEntries,
      };
    });
  }

  private async getDecisionHeatmap(tenantId: string, interval: string) {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<{
        hour: string;
        allow_count: string;
        deny_count: string;
      }>(
        `SELECT
           date_trunc('hour', created_at)::text AS hour,
           SUM(CASE WHEN decision = 'allow' THEN 1 ELSE 0 END)::text AS allow_count,
           SUM(CASE WHEN decision = 'deny' THEN 1 ELSE 0 END)::text AS deny_count
         FROM authz.decision_events
         WHERE created_at >= NOW() - INTERVAL '${interval}'
         GROUP BY date_trunc('hour', created_at)
         ORDER BY hour`
      );

      return result.rows.map((r) => ({
        hour: r.hour,
        allow_count: parseInt(r.allow_count) || 0,
        deny_count: parseInt(r.deny_count) || 0,
      }));
    });
  }
}
