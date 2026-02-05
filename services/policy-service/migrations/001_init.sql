CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";

CREATE SCHEMA IF NOT EXISTS authz;

CREATE TABLE IF NOT EXISTS authz.tenants (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    isolation_tier TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS authz.users (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES authz.tenants (id),
    email CITEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, email)
);

CREATE TABLE IF NOT EXISTS authz.policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants (id),
    type TEXT NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL,
    hash TEXT NOT NULL,
    current_version INTEGER NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS authz.policy_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_id UUID NOT NULL REFERENCES authz.policies (id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    definition_yaml TEXT NOT NULL,
    change_notes TEXT,
    hash TEXT NOT NULL,
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revision INTEGER NOT NULL DEFAULT 0,
    UNIQUE (policy_id, version)
);

CREATE TABLE IF NOT EXISTS authz.policy_workflow_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_id UUID NOT NULL REFERENCES authz.policies (id) ON DELETE CASCADE,
    policy_version INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    actor_id UUID NOT NULL,
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION authz.touch_policies_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_policies_updated_at ON authz.policies;

CREATE TRIGGER trg_policies_updated_at
BEFORE UPDATE ON authz.policies
FOR EACH ROW
EXECUTE FUNCTION authz.touch_policies_updated_at();

CREATE OR REPLACE FUNCTION authz.current_tenant_id()
RETURNS UUID AS $$
DECLARE
    value TEXT;
BEGIN
    BEGIN
        value := current_setting('app.current_tenant', true);
    EXCEPTION WHEN OTHERS THEN
        value := NULL;
    END;

    IF value IS NULL OR value = '' THEN
        RETURN NULL;
    END IF;

    RETURN value::UUID;
EXCEPTION WHEN invalid_text_representation THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

ALTER TABLE authz.policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.policy_workflow_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS policies_tenant_isolation ON authz.policies;
DROP POLICY IF EXISTS policy_versions_tenant_isolation ON authz.policy_versions;
DROP POLICY IF EXISTS policy_workflow_tenant_isolation ON authz.policy_workflow_events;

CREATE POLICY policies_tenant_isolation ON authz.policies
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

CREATE POLICY policy_versions_tenant_isolation ON authz.policy_versions
USING (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.policies WHERE id = policy_id) = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.policies WHERE id = policy_id) = authz.current_tenant_id()
);

CREATE POLICY policy_workflow_tenant_isolation ON authz.policy_workflow_events
USING (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.policies WHERE id = policy_id) = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.policies WHERE id = policy_id) = authz.current_tenant_id()
);