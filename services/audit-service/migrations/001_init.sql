CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE SCHEMA IF NOT EXISTS authz;

CREATE TABLE IF NOT EXISTS authz.audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants (id),
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    hash TEXT NOT NULL,
    prev_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_events_tenant_created_at
    ON authz.audit_events (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_events_entity
    ON authz.audit_events (entity_type, entity_id);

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

ALTER TABLE authz.audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS audit_events_tenant_isolation ON authz.audit_events;

CREATE POLICY audit_events_tenant_isolation ON authz.audit_events
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);