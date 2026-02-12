-- ============================================================================
-- Seed 10 official policy templates
-- ============================================================================

INSERT INTO authz.policy_templates (name, description, category, industry, compliance_frameworks, definition_yaml, scenarios, is_official) VALUES
(
  'HIPAA Patient Records',
  'Restrict access to patient health records with MFA, audit logging, and time-based access controls.',
  'Healthcare',
  'Healthcare',
  ARRAY['HIPAA'],
  E'permissions:\n  - resource: "patient_records"\n    action: "read"\n  - resource: "patient_records"\n    action: "write"\n\nabac_policies:\n  - name: "MFA required for PHI"\n    effect: "allow"\n    resources: ["patient_records"]\n    actions: ["read", "write"]\n    conditions:\n      - attribute: "auth.mfa_verified"\n        operator: "equals"\n        value: true\n    obligations:\n      - type: "audit_logging"\n        level: "high"\n      - type: "data_masking"\n        data_types: ["phi"]',
  '[{"name":"Doctor reads records","subject_id":"doctor-1","resource":"patient_records","action":"read","expected":"allow","context":{"auth.mfa_verified":"true"}},{"name":"Unauthenticated read denied","subject_id":"anonymous","resource":"patient_records","action":"read","expected":"deny","context":{}}]'::jsonb,
  true
),
(
  'FedRAMP Government Systems',
  'Access controls for government systems compliant with FedRAMP moderate baseline.',
  'Government',
  'Government',
  ARRAY['FEDRAMP'],
  E'permissions:\n  - resource: "government_systems"\n    action: "read"\n  - resource: "government_systems"\n    action: "admin"\n\nabac_policies:\n  - name: "Least privilege access"\n    effect: "allow"\n    resources: ["government_systems"]\n    actions: ["read"]\n    conditions:\n      - attribute: "user.clearance_level"\n        operator: "gte"\n        value: 2\n    obligations:\n      - type: "audit_logging"\n        level: "high"\n      - type: "session_timeout"\n        timeout_seconds: 900',
  '[{"name":"Cleared user can read","subject_id":"agent-1","resource":"government_systems","action":"read","expected":"allow","context":{"user.clearance_level":"3"}},{"name":"Low clearance denied","subject_id":"intern-1","resource":"government_systems","action":"read","expected":"deny","context":{"user.clearance_level":"1"}}]'::jsonb,
  true
),
(
  'Financial Trading Platform',
  'Role-based access for trading systems with time-based restrictions and dual approval.',
  'Finance',
  'Finance',
  ARRAY['SOC2', 'PCI_DSS'],
  E'permissions:\n  - resource: "trades"\n    action: "execute"\n  - resource: "trades"\n    action: "approve"\n  - resource: "reports"\n    action: "read"\n\nabac_policies:\n  - name: "Trading hours only"\n    effect: "allow"\n    resources: ["trades"]\n    actions: ["execute"]\n    conditions:\n      - attribute: "time.hour"\n        operator: "between"\n        value: [9, 16]\n      - attribute: "time.day_of_week"\n        operator: "in"\n        value: [1, 2, 3, 4, 5]',
  '[{"name":"Trade during market hours","subject_id":"trader-1","resource":"trades","action":"execute","expected":"allow","context":{"time.hour":"10","time.day_of_week":"3"}}]'::jsonb,
  true
),
(
  'SaaS Multi-Tenant',
  'Tenant-isolated access control for SaaS applications with role hierarchy.',
  'SaaS',
  'Technology',
  ARRAY['SOC2'],
  E'permissions:\n  - resource: "projects"\n    action: "read"\n  - resource: "projects"\n    action: "write"\n  - resource: "settings"\n    action: "admin"\n\nabac_policies:\n  - name: "Tenant isolation"\n    effect: "allow"\n    resources: ["projects", "settings"]\n    actions: ["read", "write", "admin"]\n    conditions:\n      - attribute: "user.tenant_id"\n        operator: "equals"\n        value: "$resource.tenant_id"',
  '[{"name":"Same tenant access","subject_id":"user-1","resource":"projects","action":"read","expected":"allow","context":{"user.tenant_id":"tenant-1","resource.tenant_id":"tenant-1"}}]'::jsonb,
  true
),
(
  'Zero-Trust API Gateway',
  'API gateway policies implementing zero-trust principles with mTLS and token validation.',
  'Security',
  'Technology',
  ARRAY['SOC2', 'FEDRAMP'],
  E'permissions:\n  - resource: "api/*"\n    action: "invoke"\n\nabac_policies:\n  - name: "mTLS required"\n    effect: "allow"\n    resources: ["api/*"]\n    actions: ["invoke"]\n    conditions:\n      - attribute: "connection.mtls_verified"\n        operator: "equals"\n        value: true\n      - attribute: "token.valid"\n        operator: "equals"\n        value: true\n      - attribute: "token.scope"\n        operator: "contains"\n        value: "$resource.required_scope"',
  '[{"name":"Valid mTLS client","subject_id":"service-a","resource":"api/users","action":"invoke","expected":"allow","context":{"connection.mtls_verified":"true","token.valid":"true","token.scope":"users:read"}}]'::jsonb,
  true
),
(
  'Microservices mTLS',
  'Service-to-service authorization using mutual TLS certificates and service identity.',
  'Security',
  'Technology',
  ARRAY['SOC2'],
  E'permissions:\n  - resource: "service/*"\n    action: "call"\n\nabac_policies:\n  - name: "Service mesh auth"\n    effect: "allow"\n    resources: ["service/*"]\n    actions: ["call"]\n    conditions:\n      - attribute: "caller.service_identity"\n        operator: "in"\n        value: "$resource.allowed_callers"\n      - attribute: "caller.mtls_cert_valid"\n        operator: "equals"\n        value: true',
  '[]'::jsonb,
  true
),
(
  'Data Lake Access',
  'Column and row-level access controls for data lake tables with classification-based filtering.',
  'Data',
  'Technology',
  ARRAY['GDPR', 'HIPAA'],
  E'permissions:\n  - resource: "datalake/tables/*"\n    action: "query"\n  - resource: "datalake/tables/*"\n    action: "export"\n\nabac_policies:\n  - name: "Classification-based access"\n    effect: "allow"\n    resources: ["datalake/tables/*"]\n    actions: ["query"]\n    conditions:\n      - attribute: "user.data_classification_level"\n        operator: "gte"\n        value: "$resource.classification_level"\n    obligations:\n      - type: "data_masking"\n        data_types: ["pii", "phi"]',
  '[]'::jsonb,
  true
),
(
  'IoT Device Authentication',
  'Device-level authorization for IoT fleets with certificate pinning and fleet management.',
  'IoT',
  'Manufacturing',
  ARRAY[]::text[],
  E'permissions:\n  - resource: "device/telemetry"\n    action: "publish"\n  - resource: "device/commands"\n    action: "subscribe"\n\nabac_policies:\n  - name: "Fleet device auth"\n    effect: "allow"\n    resources: ["device/*"]\n    actions: ["publish", "subscribe"]\n    conditions:\n      - attribute: "device.fleet_id"\n        operator: "equals"\n        value: "$resource.fleet_id"\n      - attribute: "device.cert_fingerprint"\n        operator: "in"\n        value: "$fleet.trusted_certs"',
  '[]'::jsonb,
  true
),
(
  'Multi-Cloud Identity Federation',
  'Federated identity policies for multi-cloud environments with provider trust chains.',
  'Cloud',
  'Technology',
  ARRAY['SOC2', 'FEDRAMP'],
  E'permissions:\n  - resource: "cloud/*"\n    action: "manage"\n  - resource: "cloud/*"\n    action: "read"\n\nabac_policies:\n  - name: "Federated identity"\n    effect: "allow"\n    resources: ["cloud/*"]\n    actions: ["manage", "read"]\n    conditions:\n      - attribute: "identity.provider"\n        operator: "in"\n        value: ["azure-ad", "okta", "aws-iam"]\n      - attribute: "identity.federation_trust"\n        operator: "equals"\n        value: true',
  '[]'::jsonb,
  true
),
(
  'Emergency Break-Glass',
  'Emergency access policy allowing elevated privileges with mandatory audit and time limits.',
  'Security',
  'Healthcare',
  ARRAY['HIPAA', 'SOC2'],
  E'permissions:\n  - resource: "*"\n    action: "*"\n\nabac_policies:\n  - name: "Break-glass override"\n    effect: "allow"\n    resources: ["*"]\n    actions: ["*"]\n    conditions:\n      - attribute: "emergency.active"\n        operator: "equals"\n        value: true\n      - attribute: "user.break_glass_authorized"\n        operator: "equals"\n        value: true\n    obligations:\n      - type: "audit_logging"\n        level: "critical"\n      - type: "session_timeout"\n        timeout_seconds: 1800\n      - type: "notification"\n        notify: ["security-team", "compliance-officer"]',
  '[{"name":"Break-glass access","subject_id":"admin-1","resource":"patient_records","action":"write","expected":"allow","context":{"emergency.active":"true","user.break_glass_authorized":"true"}}]'::jsonb,
  true
)
ON CONFLICT (name) DO NOTHING;
