-- ============================================================================
-- Decision Events table — captures every authorization decision for
-- observability, compliance reporting, and shadow-mode comparison.
-- ============================================================================

CREATE TABLE IF NOT EXISTS authz.decision_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL,
  decision_id     TEXT NOT NULL UNIQUE,
  principal_hash  TEXT NOT NULL,
  resource_urn    TEXT NOT NULL,
  action          TEXT NOT NULL,
  decision        TEXT NOT NULL CHECK (decision IN ('allow', 'deny', 'abstain', 'error')),
  policy_urn      TEXT,
  enforcement_domain TEXT NOT NULL DEFAULT 'internal' CHECK (enforcement_domain IN ('internal', 'external', 'cross')),
  enforcement_point  TEXT,
  evaluation_ms   REAL NOT NULL DEFAULT 0,
  context_attributes_hash TEXT,
  trace           JSONB DEFAULT '[]'::jsonb,
  caller_type     TEXT,
  sdk_version     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_decision_events_tenant_time
  ON authz.decision_events (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_decision_events_resource_urn
  ON authz.decision_events (resource_urn);

CREATE INDEX IF NOT EXISTS idx_decision_events_policy_urn
  ON authz.decision_events (policy_urn);

-- RLS
ALTER TABLE authz.decision_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS decision_events_tenant_isolation ON authz.decision_events;
CREATE POLICY decision_events_tenant_isolation ON authz.decision_events
  USING (tenant_id::text = current_setting('app.current_tenant', true));
