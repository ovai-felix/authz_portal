-- ============================================================================
-- Extended policy lifecycle: draft → in_review → approved → active → shadow → deprecated → revoked
-- ============================================================================

-- Drop old constraint and add extended status values
ALTER TABLE authz.policies DROP CONSTRAINT IF EXISTS policies_status_check;
ALTER TABLE authz.policies ADD CONSTRAINT policies_status_check
  CHECK (status IN ('draft', 'in_review', 'approved', 'active', 'shadow', 'deprecated', 'revoked'));

-- Add new lifecycle columns
ALTER TABLE authz.policies ADD COLUMN IF NOT EXISTS urn TEXT;
ALTER TABLE authz.policies ADD COLUMN IF NOT EXISTS domain TEXT DEFAULT 'internal';
ALTER TABLE authz.policies ADD COLUMN IF NOT EXISTS deprecated_at TIMESTAMPTZ;
ALTER TABLE authz.policies ADD COLUMN IF NOT EXISTS deprecated_by UUID;
ALTER TABLE authz.policies ADD COLUMN IF NOT EXISTS replacement_policy_id UUID REFERENCES authz.policies(id);
ALTER TABLE authz.policies ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Indexes for new columns
CREATE INDEX IF NOT EXISTS idx_policies_urn ON authz.policies (urn) WHERE urn IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_policies_tenant_domain ON authz.policies (tenant_id, domain);
CREATE INDEX IF NOT EXISTS idx_policies_tags ON authz.policies USING GIN (tags);
