-- Phase 4: Domain Registry for federated policy enforcement
-- Enables multi-domain policy management with engine routing

CREATE TABLE IF NOT EXISTS authz.policy_domains (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id     UUID NOT NULL DEFAULT current_setting('app.current_tenant')::uuid,
  name          TEXT NOT NULL,
  urn_prefix    TEXT NOT NULL,
  description   TEXT,
  engine_type   TEXT NOT NULL CHECK (engine_type IN ('internal', 'external', 'hybrid')),
  engine_endpoint TEXT,
  owner_id      UUID,
  metadata      JSONB DEFAULT '{}',
  is_active     BOOLEAN DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

-- Unique domain name per tenant
CREATE UNIQUE INDEX IF NOT EXISTS idx_policy_domains_tenant_name
  ON authz.policy_domains (tenant_id, name);

-- URN prefix lookup
CREATE UNIQUE INDEX IF NOT EXISTS idx_policy_domains_tenant_urn
  ON authz.policy_domains (tenant_id, urn_prefix);

-- RLS
ALTER TABLE authz.policy_domains ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS policy_domains_tenant_isolation ON authz.policy_domains;
CREATE POLICY policy_domains_tenant_isolation ON authz.policy_domains
  USING (tenant_id = current_setting('app.current_tenant')::uuid);

-- Cross-domain resolution log
CREATE TABLE IF NOT EXISTS authz.cross_domain_resolutions (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id       UUID NOT NULL DEFAULT current_setting('app.current_tenant')::uuid,
  source_domain   TEXT NOT NULL,
  target_domain   TEXT NOT NULL,
  resource_urn    TEXT NOT NULL,
  action          TEXT NOT NULL,
  resolution      TEXT NOT NULL CHECK (resolution IN ('delegated', 'denied', 'allowed', 'error')),
  latency_ms      FLOAT,
  trace           JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cross_domain_resolutions_tenant_time
  ON authz.cross_domain_resolutions (tenant_id, created_at DESC);

ALTER TABLE authz.cross_domain_resolutions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cross_domain_resolutions_tenant ON authz.cross_domain_resolutions;
CREATE POLICY cross_domain_resolutions_tenant ON authz.cross_domain_resolutions
  USING (tenant_id = current_setting('app.current_tenant')::uuid);
