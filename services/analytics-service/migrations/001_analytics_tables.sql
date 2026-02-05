-- Analytics Service Tables
-- Depends on authz schema and tenants table from policy-service migrations

-- ============================================================================
-- Analytics Metrics (time-bucketed)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.analytics_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    metric_name TEXT NOT NULL,
    metric_value DOUBLE PRECISION NOT NULL DEFAULT 0,
    dimensions JSONB NOT NULL DEFAULT '{}'::JSONB,
    bucket_start TIMESTAMPTZ NOT NULL,
    bucket_size TEXT NOT NULL DEFAULT '5min' CHECK (bucket_size IN ('1min', '5min')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_metrics_tenant_bucket
    ON authz.analytics_metrics(tenant_id, metric_name, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_bucket
    ON authz.analytics_metrics(bucket_start DESC);

-- ============================================================================
-- Analytics Rollups (pre-aggregated hourly/daily)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.analytics_rollups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    metric_name TEXT NOT NULL,
    dimensions JSONB NOT NULL DEFAULT '{}'::JSONB,
    rollup_period TEXT NOT NULL CHECK (rollup_period IN ('hourly', 'daily')),
    period_start TIMESTAMPTZ NOT NULL,
    sum_value DOUBLE PRECISION NOT NULL DEFAULT 0,
    count_value BIGINT NOT NULL DEFAULT 0,
    min_value DOUBLE PRECISION,
    max_value DOUBLE PRECISION,
    avg_value DOUBLE PRECISION,
    p95_value DOUBLE PRECISION,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, metric_name, rollup_period, period_start, dimensions)
);

CREATE INDEX IF NOT EXISTS idx_analytics_rollups_tenant_period
    ON authz.analytics_rollups(tenant_id, metric_name, rollup_period, period_start DESC);

-- ============================================================================
-- Anomaly Alerts
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.anomaly_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    alert_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'investigating', 'resolved', 'false_positive')),
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    acknowledged_by UUID,
    acknowledged_at TIMESTAMPTZ,
    resolved_by UUID,
    resolved_at TIMESTAMPTZ,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_anomaly_alerts_tenant_status
    ON authz.anomaly_alerts(tenant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_anomaly_alerts_tenant_severity
    ON authz.anomaly_alerts(tenant_id, severity, created_at DESC);

-- ============================================================================
-- Anomaly Baselines (per-tenant statistical baselines)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.anomaly_baselines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    metric_name TEXT NOT NULL,
    dimensions JSONB NOT NULL DEFAULT '{}'::JSONB,
    mean_value DOUBLE PRECISION NOT NULL DEFAULT 0,
    stddev_value DOUBLE PRECISION NOT NULL DEFAULT 0,
    sample_count BIGINT NOT NULL DEFAULT 0,
    computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, metric_name, dimensions)
);

CREATE INDEX IF NOT EXISTS idx_anomaly_baselines_tenant
    ON authz.anomaly_baselines(tenant_id, metric_name);

-- ============================================================================
-- Updated at trigger for anomaly alerts
-- ============================================================================
CREATE OR REPLACE FUNCTION authz.touch_anomaly_alerts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_anomaly_alerts_updated_at ON authz.anomaly_alerts;
CREATE TRIGGER trg_anomaly_alerts_updated_at
BEFORE UPDATE ON authz.anomaly_alerts
FOR EACH ROW
EXECUTE FUNCTION authz.touch_anomaly_alerts_updated_at();

-- ============================================================================
-- Row Level Security
-- ============================================================================
ALTER TABLE authz.analytics_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.analytics_rollups ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.anomaly_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.anomaly_baselines ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS analytics_metrics_tenant ON authz.analytics_metrics;
CREATE POLICY analytics_metrics_tenant ON authz.analytics_metrics
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS analytics_rollups_tenant ON authz.analytics_rollups;
CREATE POLICY analytics_rollups_tenant ON authz.analytics_rollups
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS anomaly_alerts_tenant ON authz.anomaly_alerts;
CREATE POLICY anomaly_alerts_tenant ON authz.anomaly_alerts
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS anomaly_baselines_tenant ON authz.anomaly_baselines;
CREATE POLICY anomaly_baselines_tenant ON authz.anomaly_baselines
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);
