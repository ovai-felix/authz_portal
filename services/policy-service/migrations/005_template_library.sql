-- ============================================================================
-- Policy Templates — database-backed template library with search.
-- ============================================================================

CREATE TABLE IF NOT EXISTS authz.policy_templates (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  TEXT NOT NULL UNIQUE,
  description           TEXT NOT NULL,
  category              TEXT NOT NULL,
  industry              TEXT,
  compliance_frameworks TEXT[] DEFAULT '{}',
  definition_yaml       TEXT NOT NULL,
  scenarios             JSONB DEFAULT '[]'::jsonb,
  usage_count           INTEGER NOT NULL DEFAULT 0,
  is_official           BOOLEAN NOT NULL DEFAULT false,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_policy_templates_category ON authz.policy_templates (category);
CREATE INDEX IF NOT EXISTS idx_policy_templates_industry ON authz.policy_templates (industry) WHERE industry IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_policy_templates_frameworks ON authz.policy_templates USING GIN (compliance_frameworks);
