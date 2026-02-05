-- Migration 002: ABAC policies and conditions
-- Adds attribute-based access control tables for hybrid RBAC+ABAC evaluation.

CREATE TABLE IF NOT EXISTS authz.abac_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants (id),
    name TEXT NOT NULL,
    description TEXT,
    priority INTEGER NOT NULL DEFAULT 0,
    effect TEXT NOT NULL CHECK (effect IN ('allow', 'deny')),
    resource_pattern TEXT NOT NULL,
    action_pattern TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT true,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS authz.abac_conditions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_id UUID NOT NULL REFERENCES authz.abac_policies (id) ON DELETE CASCADE,
    attribute_source TEXT NOT NULL CHECK (attribute_source IN ('subject', 'resource', 'environment', 'context')),
    attribute_key TEXT NOT NULL,
    operator TEXT NOT NULL CHECK (operator IN ('eq', 'neq', 'in', 'not_in', 'gt', 'gte', 'lt', 'lte', 'contains', 'starts_with', 'regex', 'exists')),
    value JSONB NOT NULL DEFAULT '""'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx_abac_policies_tenant_resource
    ON authz.abac_policies (tenant_id, resource_pattern);

CREATE INDEX IF NOT EXISTS idx_abac_policies_tenant_enabled
    ON authz.abac_policies (tenant_id, enabled)
    WHERE enabled = true;

CREATE INDEX IF NOT EXISTS idx_abac_conditions_policy_id
    ON authz.abac_conditions (policy_id);

-- Updated-at trigger
DROP TRIGGER IF EXISTS trg_abac_policies_updated_at ON authz.abac_policies;
CREATE TRIGGER trg_abac_policies_updated_at
BEFORE UPDATE ON authz.abac_policies
FOR EACH ROW
EXECUTE FUNCTION authz.touch_policies_updated_at();

-- Row Level Security
ALTER TABLE authz.abac_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.abac_conditions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS abac_policies_tenant_isolation ON authz.abac_policies;
DROP POLICY IF EXISTS abac_conditions_tenant_isolation ON authz.abac_conditions;

CREATE POLICY abac_policies_tenant_isolation ON authz.abac_policies
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

CREATE POLICY abac_conditions_tenant_isolation ON authz.abac_conditions
USING (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.abac_policies WHERE id = policy_id) = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.abac_policies WHERE id = policy_id) = authz.current_tenant_id()
);
