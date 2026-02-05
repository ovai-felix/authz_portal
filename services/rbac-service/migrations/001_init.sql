CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE SCHEMA IF NOT EXISTS authz;

CREATE TABLE IF NOT EXISTS authz.portal_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS authz.portal_user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES authz.users (id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES authz.portal_roles (id) ON DELETE CASCADE,
    assigned_by UUID NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS authz.roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants (id),
    name TEXT NOT NULL,
    description TEXT,
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS authz.permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants (id),
    name TEXT NOT NULL,
    resource TEXT NOT NULL,
    action TEXT NOT NULL,
    attributes JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, resource, action)
);

CREATE TABLE IF NOT EXISTS authz.role_permissions (
    role_id UUID NOT NULL REFERENCES authz.roles (id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES authz.permissions (id) ON DELETE CASCADE,
    scope TEXT DEFAULT 'tenant',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS authz.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES authz.users (id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES authz.roles (id) ON DELETE CASCADE,
    assignment_type TEXT NOT NULL DEFAULT 'permanent',
    expires_at TIMESTAMPTZ,
    granted_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, role_id)
);

CREATE OR REPLACE FUNCTION authz.touch_roles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_roles_updated_at ON authz.roles;

CREATE TRIGGER trg_roles_updated_at
BEFORE UPDATE ON authz.roles
FOR EACH ROW
EXECUTE FUNCTION authz.touch_roles_updated_at();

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

ALTER TABLE authz.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS roles_tenant_isolation ON authz.roles;
DROP POLICY IF EXISTS permissions_tenant_isolation ON authz.permissions;
DROP POLICY IF EXISTS role_permissions_tenant_isolation ON authz.role_permissions;
DROP POLICY IF EXISTS user_roles_tenant_isolation ON authz.user_roles;

CREATE POLICY roles_tenant_isolation ON authz.roles
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

CREATE POLICY permissions_tenant_isolation ON authz.permissions
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

CREATE POLICY role_permissions_tenant_isolation ON authz.role_permissions
USING (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.roles WHERE id = role_id) = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.roles WHERE id = role_id) = authz.current_tenant_id()
);

CREATE POLICY user_roles_tenant_isolation ON authz.user_roles
USING (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.roles WHERE id = role_id) = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR (SELECT tenant_id FROM authz.roles WHERE id = role_id) = authz.current_tenant_id()
);