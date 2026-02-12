-- ============================================================================
-- Policy Catalog + Governance — centralized policy registry with conflict
-- detection and governance workflow tracking.
-- ============================================================================

CREATE TABLE IF NOT EXISTS authz.policy_catalog (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL,
  policy_urn        TEXT NOT NULL,
  name              TEXT NOT NULL,
  domain            TEXT NOT NULL DEFAULT 'internal' CHECK (domain IN ('internal', 'external', 'cross')),
  source_engine     TEXT DEFAULT 'policy-service',
  compliance_tags   TEXT[] DEFAULT '{}',
  owner_id          UUID,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (tenant_id, policy_urn)
);

CREATE INDEX IF NOT EXISTS idx_policy_catalog_tenant ON authz.policy_catalog (tenant_id);
CREATE INDEX IF NOT EXISTS idx_policy_catalog_domain ON authz.policy_catalog (tenant_id, domain);
CREATE INDEX IF NOT EXISTS idx_policy_catalog_tags ON authz.policy_catalog USING GIN (compliance_tags);

ALTER TABLE authz.policy_catalog ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS policy_catalog_tenant_isolation ON authz.policy_catalog;
CREATE POLICY policy_catalog_tenant_isolation ON authz.policy_catalog
  USING (tenant_id::text = current_setting('app.current_tenant', true));

-- ============================================================================

CREATE TABLE IF NOT EXISTS authz.governance_actions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL,
  catalog_entry_id  UUID NOT NULL REFERENCES authz.policy_catalog(id) ON DELETE CASCADE,
  action_type       TEXT NOT NULL CHECK (action_type IN (
    'submitted_for_review', 'reviewed', 'approved', 'rejected',
    'conflict_detected', 'conflict_resolved', 'published', 'deprecated'
  )),
  actor_id          UUID,
  comment           TEXT,
  metadata          JSONB DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_governance_actions_catalog ON authz.governance_actions (catalog_entry_id);
CREATE INDEX IF NOT EXISTS idx_governance_actions_tenant ON authz.governance_actions (tenant_id);

ALTER TABLE authz.governance_actions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS governance_actions_tenant_isolation ON authz.governance_actions;
CREATE POLICY governance_actions_tenant_isolation ON authz.governance_actions
  USING (tenant_id::text = current_setting('app.current_tenant', true));

-- ============================================================================

CREATE TABLE IF NOT EXISTS authz.policy_conflicts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL,
  policy_a_urn    TEXT NOT NULL,
  policy_b_urn    TEXT NOT NULL,
  conflict_type   TEXT NOT NULL CHECK (conflict_type IN ('overlap', 'contradiction', 'shadow', 'escalation')),
  severity        TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  description     TEXT,
  resolved        BOOLEAN NOT NULL DEFAULT false,
  resolved_at     TIMESTAMPTZ,
  resolved_by     UUID,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_policy_conflicts_tenant ON authz.policy_conflicts (tenant_id);
CREATE INDEX IF NOT EXISTS idx_policy_conflicts_unresolved ON authz.policy_conflicts (tenant_id, resolved) WHERE NOT resolved;

ALTER TABLE authz.policy_conflicts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS policy_conflicts_tenant_isolation ON authz.policy_conflicts;
CREATE POLICY policy_conflicts_tenant_isolation ON authz.policy_conflicts
  USING (tenant_id::text = current_setting('app.current_tenant', true));
