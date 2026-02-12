-- Phase 4: Audit reports table for compliance reporting

CREATE TABLE IF NOT EXISTS authz.audit_reports (
  id            TEXT PRIMARY KEY,
  tenant_id     UUID NOT NULL DEFAULT current_setting('app.current_tenant')::uuid,
  report_type   TEXT NOT NULL CHECK (report_type IN ('compliance_summary', 'decision_analysis', 'access_review', 'anomaly_report')),
  title         TEXT NOT NULL,
  period_start  TIMESTAMPTZ NOT NULL,
  period_end    TIMESTAMPTZ NOT NULL,
  filters       JSONB DEFAULT '{}',
  data          JSONB DEFAULT '{}',
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'generating', 'completed', 'failed')),
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_reports_tenant_time
  ON authz.audit_reports (tenant_id, created_at DESC);

ALTER TABLE authz.audit_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS audit_reports_tenant_isolation ON authz.audit_reports;
CREATE POLICY audit_reports_tenant_isolation ON authz.audit_reports
  USING (tenant_id = current_setting('app.current_tenant')::uuid);
