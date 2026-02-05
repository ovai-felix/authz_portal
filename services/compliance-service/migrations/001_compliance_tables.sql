-- Compliance Service Tables
-- Depends on authz schema and tenants table from policy-service migrations

-- ============================================================================
-- Compliance Frameworks (reference data)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.compliance_frameworks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    version TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Compliance Controls (per-framework checks)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.compliance_controls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    framework_id UUID NOT NULL REFERENCES authz.compliance_frameworks(id) ON DELETE CASCADE,
    control_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
    category TEXT NOT NULL,
    check_config JSONB NOT NULL DEFAULT '{}'::JSONB,
    auto_fix_config JSONB,
    remediation TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (framework_id, control_id)
);

-- ============================================================================
-- Compliance Validations (validation runs)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.compliance_validations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    policy_id UUID NOT NULL,
    framework_id UUID NOT NULL REFERENCES authz.compliance_frameworks(id),
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
    compliant BOOLEAN NOT NULL DEFAULT false,
    total_controls INTEGER NOT NULL DEFAULT 0,
    passed_controls INTEGER NOT NULL DEFAULT 0,
    failed_controls INTEGER NOT NULL DEFAULT 0,
    definition_yaml TEXT NOT NULL,
    validated_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_compliance_validations_tenant
    ON authz.compliance_validations(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_compliance_validations_policy
    ON authz.compliance_validations(policy_id, framework_id, created_at DESC);

-- ============================================================================
-- Compliance Findings (individual findings per validation)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.compliance_findings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    validation_id UUID NOT NULL REFERENCES authz.compliance_validations(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    control_id TEXT NOT NULL,
    control_title TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
    status TEXT NOT NULL CHECK (status IN ('pass', 'fail', 'warning', 'not_applicable')),
    message TEXT NOT NULL,
    remediation TEXT,
    auto_fixable BOOLEAN NOT NULL DEFAULT false,
    fix_type TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_compliance_findings_validation
    ON authz.compliance_findings(validation_id);
CREATE INDEX IF NOT EXISTS idx_compliance_findings_tenant
    ON authz.compliance_findings(tenant_id, severity);

-- ============================================================================
-- Compliance Score History (periodic snapshots for trends)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.compliance_score_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    framework_id UUID NOT NULL REFERENCES authz.compliance_frameworks(id),
    policy_id UUID NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
    compliant BOOLEAN NOT NULL DEFAULT false,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_compliance_score_history_tenant
    ON authz.compliance_score_history(tenant_id, framework_id, recorded_at DESC);

-- ============================================================================
-- Compliance Auto-Fixes (audit trail of applied fixes)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.compliance_auto_fixes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    validation_id UUID REFERENCES authz.compliance_validations(id),
    policy_id UUID NOT NULL,
    fix_type TEXT NOT NULL,
    control_id TEXT NOT NULL,
    original_yaml TEXT NOT NULL,
    fixed_yaml TEXT NOT NULL,
    applied_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_compliance_auto_fixes_tenant
    ON authz.compliance_auto_fixes(tenant_id, created_at DESC);

-- ============================================================================
-- Data Retention Policies (per-tenant configuration)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.data_retention_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    entity_type TEXT NOT NULL,
    retention_days INTEGER NOT NULL DEFAULT 2555,
    archive_after_days INTEGER,
    delete_after_archive BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB DEFAULT '{}'::JSONB,
    created_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, entity_type)
);

-- ============================================================================
-- Data Classification Tags
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.data_classification_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    classification TEXT NOT NULL CHECK (classification IN ('public', 'internal', 'confidential', 'pii', 'phi', 'pci')),
    tagged_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_data_classification_tags_tenant
    ON authz.data_classification_tags(tenant_id, classification);

-- ============================================================================
-- Audit Documents (generated compliance reports)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authz.audit_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES authz.tenants(id),
    title TEXT NOT NULL,
    document_type TEXT NOT NULL,
    framework_code TEXT,
    content JSONB NOT NULL,
    generated_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_documents_tenant
    ON authz.audit_documents(tenant_id, created_at DESC);

-- ============================================================================
-- Row Level Security
-- ============================================================================
ALTER TABLE authz.compliance_validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.compliance_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.compliance_score_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.compliance_auto_fixes ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.data_retention_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.data_classification_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE authz.audit_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS compliance_validations_tenant ON authz.compliance_validations;
CREATE POLICY compliance_validations_tenant ON authz.compliance_validations
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS compliance_findings_tenant ON authz.compliance_findings;
CREATE POLICY compliance_findings_tenant ON authz.compliance_findings
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS compliance_score_history_tenant ON authz.compliance_score_history;
CREATE POLICY compliance_score_history_tenant ON authz.compliance_score_history
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS compliance_auto_fixes_tenant ON authz.compliance_auto_fixes;
CREATE POLICY compliance_auto_fixes_tenant ON authz.compliance_auto_fixes
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS data_retention_policies_tenant ON authz.data_retention_policies;
CREATE POLICY data_retention_policies_tenant ON authz.data_retention_policies
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS data_classification_tags_tenant ON authz.data_classification_tags;
CREATE POLICY data_classification_tags_tenant ON authz.data_classification_tags
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);

DROP POLICY IF EXISTS audit_documents_tenant ON authz.audit_documents;
CREATE POLICY audit_documents_tenant ON authz.audit_documents
USING (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
)
WITH CHECK (
    authz.current_tenant_id() IS NULL
    OR tenant_id = authz.current_tenant_id()
);
