import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { AuditRepository } from "../repositories/audit.repository";
import { z } from "zod";
import { withTenant, generateId } from "@idme/common-middleware";
import { Pool } from "pg";

const CreateReportSchema = z.object({
  report_type: z.enum(["compliance_summary", "decision_analysis", "access_review", "anomaly_report"]),
  title: z.string().min(1),
  period_start: z.string(),
  period_end: z.string(),
  filters: z.record(z.unknown()).optional(),
});

export async function registerReportRoutes(
  app: FastifyInstance,
  opts: { repo: AuditRepository }
): Promise<void> {
  const pool = app.db;

  // Create a report
  app.post(
    "/authz/v2/audit/reports",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.tenantId;
      const input = CreateReportSchema.parse(request.body);
      const reportId = generateId("rpt");

      // Generate report data based on type
      const reportData = await generateReportData(
        pool,
        tenantId,
        input.report_type,
        input.period_start,
        input.period_end,
        input.filters ?? {}
      );

      // Store the report
      const result = await withTenant(pool, tenantId, async (client) => {
        return client.query(
          `INSERT INTO authz.audit_reports
           (id, tenant_id, report_type, title, period_start, period_end, filters, data, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'completed')
           RETURNING *`,
          [
            reportId,
            tenantId,
            input.report_type,
            input.title,
            input.period_start,
            input.period_end,
            JSON.stringify(input.filters ?? {}),
            JSON.stringify(reportData),
          ]
        );
      });

      return reply.status(201).send(result.rows[0]);
    }
  );

  // List reports
  app.get(
    "/authz/v2/audit/reports",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.tenantId;

      const result = await withTenant(pool, tenantId, async (client) => {
        return client.query(
          `SELECT id, report_type, title, period_start, period_end, status, created_at
           FROM authz.audit_reports
           ORDER BY created_at DESC
           LIMIT 50`
        );
      });

      return reply.send({ data: result.rows });
    }
  );

  // Get report by ID
  app.get(
    "/authz/v2/audit/reports/:reportId",
    async (request: FastifyRequest<{ Params: { reportId: string } }>, reply: FastifyReply) => {
      const tenantId = request.tenantId;
      const { reportId } = request.params;

      const result = await withTenant(pool, tenantId, async (client) => {
        return client.query(
          `SELECT * FROM authz.audit_reports WHERE id = $1`,
          [reportId]
        );
      });

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: "Report not found" });
      }

      return reply.send(result.rows[0]);
    }
  );
}

async function generateReportData(
  pool: Pool,
  tenantId: string,
  reportType: string,
  periodStart: string,
  periodEnd: string,
  filters: Record<string, unknown>
): Promise<Record<string, unknown>> {
  return withTenant(pool, tenantId, async (client) => {
    switch (reportType) {
      case "compliance_summary": {
        const validations = await client.query(
          `SELECT
             framework,
             COUNT(*)::int AS total_checks,
             SUM(CASE WHEN passed THEN 1 ELSE 0 END)::int AS passed_checks,
             ROUND(AVG(CASE WHEN passed THEN 1.0 ELSE 0.0 END) * 100, 1)::float AS pass_rate
           FROM authz.compliance_validations
           WHERE created_at BETWEEN $1 AND $2
           GROUP BY framework`,
          [periodStart, periodEnd]
        );

        return {
          frameworks: validations.rows,
          generated_at: new Date().toISOString(),
        };
      }

      case "decision_analysis": {
        const decisions = await client.query(
          `SELECT
             decision,
             COUNT(*)::int AS count,
             ROUND(AVG(evaluation_ms)::numeric, 2)::float AS avg_latency_ms,
             COUNT(DISTINCT resource_urn)::int AS unique_resources,
             COUNT(DISTINCT policy_urn)::int AS unique_policies
           FROM authz.decision_events
           WHERE created_at BETWEEN $1 AND $2
           GROUP BY decision`,
          [periodStart, periodEnd]
        );

        const topDenied = await client.query(
          `SELECT resource_urn, action, COUNT(*)::int AS count
           FROM authz.decision_events
           WHERE decision = 'deny'
             AND created_at BETWEEN $1 AND $2
           GROUP BY resource_urn, action
           ORDER BY count DESC
           LIMIT 20`,
          [periodStart, periodEnd]
        );

        return {
          decision_breakdown: decisions.rows,
          top_denied_resources: topDenied.rows,
          generated_at: new Date().toISOString(),
        };
      }

      case "access_review": {
        const access = await client.query(
          `SELECT
             principal_hash,
             COUNT(*)::int AS total_requests,
             SUM(CASE WHEN decision = 'allow' THEN 1 ELSE 0 END)::int AS allowed,
             SUM(CASE WHEN decision = 'deny' THEN 1 ELSE 0 END)::int AS denied,
             COUNT(DISTINCT resource_urn)::int AS unique_resources
           FROM authz.decision_events
           WHERE created_at BETWEEN $1 AND $2
           GROUP BY principal_hash
           ORDER BY total_requests DESC
           LIMIT 100`,
          [periodStart, periodEnd]
        );

        return {
          principal_access: access.rows,
          generated_at: new Date().toISOString(),
        };
      }

      case "anomaly_report": {
        const anomalies = await client.query(
          `SELECT alert_type, severity, status, details, created_at
           FROM authz.anomaly_alerts
           WHERE created_at BETWEEN $1 AND $2
           ORDER BY created_at DESC
           LIMIT 100`,
          [periodStart, periodEnd]
        );

        return {
          anomalies: anomalies.rows,
          total_count: anomalies.rows.length,
          generated_at: new Date().toISOString(),
        };
      }

      default:
        return { error: "Unknown report type", generated_at: new Date().toISOString() };
    }
  });
}
