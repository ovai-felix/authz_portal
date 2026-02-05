-- Seed compliance frameworks and controls

-- ============================================================================
-- 6 Compliance Frameworks
-- ============================================================================
INSERT INTO authz.compliance_frameworks (code, name, version, description, category) VALUES
('NIST_800_53', 'NIST SP 800-53', 'Rev 5', 'Security and Privacy Controls for Information Systems', 'federal'),
('HIPAA', 'HIPAA Security Rule', '2013', 'Health Insurance Portability and Accountability Act', 'healthcare'),
('FEDRAMP', 'FedRAMP', 'Rev 5', 'Federal Risk and Authorization Management Program', 'federal'),
('SOC2', 'SOC 2 Type II', '2017', 'Service Organization Control 2', 'industry'),
('GDPR', 'GDPR', '2018', 'General Data Protection Regulation', 'privacy'),
('PCI_DSS', 'PCI DSS', 'v4.0', 'Payment Card Industry Data Security Standard', 'financial')
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- NIST 800-53 Controls
-- ============================================================================
INSERT INTO authz.compliance_controls (framework_id, control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
SELECT f.id, c.control_id, c.title, c.description, c.severity, c.category, c.check_config::JSONB, c.auto_fix_config::JSONB, c.remediation
FROM authz.compliance_frameworks f
CROSS JOIN (VALUES
    ('AC-2', 'Account Management', 'Manage system accounts including establishing, activating, modifying, reviewing, disabling, and removing accounts', 'high', 'access_control',
     '{"check_type": "policy_has_condition", "condition_field": "role_assignment", "required": true}', NULL, 'Ensure policies define account management procedures with role assignments'),
    ('AC-3', 'Access Enforcement', 'Enforce approved authorizations for logical access to information and system resources', 'critical', 'access_control',
     '{"check_type": "policy_has_rules", "min_rules": 1, "requires_effect": true}', NULL, 'Define explicit allow/deny rules in the policy'),
    ('AC-6', 'Least Privilege', 'Employ the principle of least privilege, allowing only authorized accesses', 'high', 'access_control',
     '{"check_type": "no_wildcard_resources", "check_deny_rules": true}', NULL, 'Remove wildcard resource access and add specific deny rules'),
    ('AC-11', 'Session Lock', 'Lock session after a period of inactivity', 'medium', 'access_control',
     '{"check_type": "has_obligation", "obligation_type": "session_timeout", "max_seconds": 900}', '{"fix_type": "session-timeout", "timeout_seconds": 900}', 'Add session_timeout obligation with 15 minute maximum'),
    ('AU-2', 'Event Logging', 'Identify events that need to be logged', 'high', 'audit',
     '{"check_type": "has_obligation", "obligation_type": "audit_logging", "min_level": "standard"}', '{"fix_type": "audit-level", "level": "high"}', 'Add audit_logging obligation with appropriate level'),
    ('AU-6', 'Audit Record Review', 'Review and analyze audit records for inappropriate or unusual activity', 'medium', 'audit',
     '{"check_type": "has_obligation", "obligation_type": "audit_logging"}', NULL, 'Enable audit logging to support audit record review'),
    ('IA-2', 'Identification and Authentication', 'Uniquely identify and authenticate organizational users', 'critical', 'identification',
     '{"check_type": "has_condition", "condition_type": "authentication", "required_method": "mfa"}', '{"fix_type": "mfa", "methods": ["totp", "webauthn"]}', 'Add multi-factor authentication condition'),
    ('IA-2(1)', 'MFA for Privileged Accounts', 'Implement multi-factor authentication for access to privileged accounts', 'critical', 'identification',
     '{"check_type": "has_condition", "condition_type": "mfa_required", "for_privileged": true}', '{"fix_type": "mfa", "methods": ["totp", "webauthn"]}', 'Require MFA for privileged account access'),
    ('SC-8', 'Transmission Confidentiality', 'Protect the confidentiality of transmitted information', 'high', 'system_comms',
     '{"check_type": "has_obligation", "obligation_type": "encryption", "in_transit": true}', NULL, 'Add encryption obligation for data in transit'),
    ('SC-28', 'Protection of Information at Rest', 'Protect the confidentiality and integrity of information at rest', 'high', 'system_comms',
     '{"check_type": "has_obligation", "obligation_type": "encryption", "at_rest": true}', NULL, 'Add encryption obligation for data at rest')
) AS c(control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
WHERE f.code = 'NIST_800_53'
ON CONFLICT (framework_id, control_id) DO NOTHING;

-- ============================================================================
-- HIPAA Controls
-- ============================================================================
INSERT INTO authz.compliance_controls (framework_id, control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
SELECT f.id, c.control_id, c.title, c.description, c.severity, c.category, c.check_config::JSONB, c.auto_fix_config::JSONB, c.remediation
FROM authz.compliance_frameworks f
CROSS JOIN (VALUES
    ('164.312(a)(1)', 'Access Control', 'Implement technical policies and procedures for electronic information systems that maintain ePHI', 'critical', 'access_control',
     '{"check_type": "policy_has_rules", "min_rules": 1, "requires_effect": true}', NULL, 'Define explicit access control rules for ePHI'),
    ('164.312(a)(2)(i)', 'Unique User Identification', 'Assign a unique name/number for identifying and tracking user identity', 'high', 'access_control',
     '{"check_type": "has_condition", "condition_type": "authentication", "unique_id_required": true}', NULL, 'Ensure unique user identification in conditions'),
    ('164.312(a)(2)(iii)', 'Automatic Logoff', 'Electronic procedures that terminate an electronic session after a predetermined time of inactivity', 'medium', 'access_control',
     '{"check_type": "has_obligation", "obligation_type": "session_timeout", "max_seconds": 900}', '{"fix_type": "session-timeout", "timeout_seconds": 900}', 'Add automatic logoff after 15 minutes of inactivity'),
    ('164.312(d)', 'Person or Entity Authentication', 'Verify that a person or entity seeking access to ePHI is the one claimed', 'critical', 'identification',
     '{"check_type": "has_condition", "condition_type": "mfa_required"}', '{"fix_type": "mfa", "methods": ["totp", "webauthn"]}', 'Implement multi-factor authentication'),
    ('164.312(e)(1)', 'Transmission Security', 'Implement technical security measures to guard against unauthorized access to ePHI', 'high', 'system_comms',
     '{"check_type": "has_obligation", "obligation_type": "encryption", "in_transit": true}', NULL, 'Implement encryption for ePHI transmission'),
    ('164.312(c)(1)', 'Integrity Controls', 'Implement policies and procedures to protect ePHI from improper alteration or destruction', 'high', 'integrity',
     '{"check_type": "has_obligation", "obligation_type": "data_masking", "data_types": ["phi"]}', '{"fix_type": "data-masking", "data_types": ["phi"]}', 'Add data masking for PHI data'),
    ('164.308(a)(1)(ii)(D)', 'Information System Activity Review', 'Implement procedures to regularly review records of information system activity', 'high', 'audit',
     '{"check_type": "has_obligation", "obligation_type": "audit_logging", "min_level": "high"}', '{"fix_type": "audit-level", "level": "high"}', 'Enable high-level audit logging for ePHI access')
) AS c(control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
WHERE f.code = 'HIPAA'
ON CONFLICT (framework_id, control_id) DO NOTHING;

-- ============================================================================
-- FedRAMP Controls
-- ============================================================================
INSERT INTO authz.compliance_controls (framework_id, control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
SELECT f.id, c.control_id, c.title, c.description, c.severity, c.category, c.check_config::JSONB, c.auto_fix_config::JSONB, c.remediation
FROM authz.compliance_frameworks f
CROSS JOIN (VALUES
    ('AC-2', 'Account Management', 'Manage information system accounts', 'high', 'access_control',
     '{"check_type": "policy_has_condition", "condition_field": "role_assignment", "required": true}', NULL, 'Implement account management procedures'),
    ('AC-3', 'Access Enforcement', 'Enforce approved authorizations for logical access', 'critical', 'access_control',
     '{"check_type": "policy_has_rules", "min_rules": 1, "requires_effect": true}', NULL, 'Define access enforcement rules'),
    ('AC-6', 'Least Privilege', 'Employ the principle of least privilege', 'high', 'access_control',
     '{"check_type": "no_wildcard_resources", "check_deny_rules": true}', NULL, 'Restrict access to minimum necessary'),
    ('AC-11', 'Session Lock', 'Lock the session after period of inactivity', 'medium', 'access_control',
     '{"check_type": "has_obligation", "obligation_type": "session_timeout", "max_seconds": 900}', '{"fix_type": "session-timeout", "timeout_seconds": 900}', 'Add 15-minute session lock'),
    ('IA-2', 'Identification and Authentication', 'Uniquely identify and authenticate users', 'critical', 'identification',
     '{"check_type": "has_condition", "condition_type": "mfa_required"}', '{"fix_type": "mfa", "methods": ["totp", "webauthn"]}', 'Require MFA for all users'),
    ('AU-2', 'Audit Events', 'Determine the types of events that the system is capable of auditing', 'high', 'audit',
     '{"check_type": "has_obligation", "obligation_type": "audit_logging", "min_level": "high"}', '{"fix_type": "audit-level", "level": "high"}', 'Configure comprehensive audit logging'),
    ('SC-8', 'Transmission Confidentiality', 'Protect confidentiality of transmitted information', 'high', 'system_comms',
     '{"check_type": "has_obligation", "obligation_type": "encryption", "in_transit": true}', NULL, 'Enable transmission encryption'),
    ('SC-13', 'Cryptographic Protection', 'Implement FIPS-validated cryptography', 'high', 'system_comms',
     '{"check_type": "has_obligation", "obligation_type": "encryption"}', NULL, 'Implement FIPS-validated cryptographic mechanisms')
) AS c(control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
WHERE f.code = 'FEDRAMP'
ON CONFLICT (framework_id, control_id) DO NOTHING;

-- ============================================================================
-- SOC 2 Controls
-- ============================================================================
INSERT INTO authz.compliance_controls (framework_id, control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
SELECT f.id, c.control_id, c.title, c.description, c.severity, c.category, c.check_config::JSONB, c.auto_fix_config::JSONB, c.remediation
FROM authz.compliance_frameworks f
CROSS JOIN (VALUES
    ('CC6.1', 'Logical and Physical Access Controls', 'Logical access security software, infrastructure, and architectures have been implemented', 'critical', 'access_control',
     '{"check_type": "policy_has_rules", "min_rules": 1, "requires_effect": true}', NULL, 'Implement logical access controls with explicit rules'),
    ('CC6.2', 'User Authentication', 'Prior to issuing system credentials, registered users are authenticated', 'high', 'identification',
     '{"check_type": "has_condition", "condition_type": "authentication"}', NULL, 'Require authentication for all users'),
    ('CC6.3', 'Role-Based Access', 'Role-based access controls are in place to restrict access to authorized users', 'high', 'access_control',
     '{"check_type": "policy_has_condition", "condition_field": "role_assignment", "required": true}', NULL, 'Define role-based access controls'),
    ('CC6.6', 'System Boundaries', 'Logical access security measures are implemented to protect against threats from sources outside system boundaries', 'high', 'system_comms',
     '{"check_type": "has_obligation", "obligation_type": "encryption", "in_transit": true}', NULL, 'Protect system boundary access'),
    ('CC7.2', 'System Monitoring', 'The entity monitors system components and the operation of those components', 'medium', 'audit',
     '{"check_type": "has_obligation", "obligation_type": "audit_logging"}', '{"fix_type": "audit-level", "level": "standard"}', 'Enable system monitoring via audit logging'),
    ('CC8.1', 'Change Management', 'Changes to infrastructure, data, software, and procedures are authorized', 'medium', 'change_mgmt',
     '{"check_type": "policy_has_rules", "min_rules": 1}', NULL, 'Implement change management controls')
) AS c(control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
WHERE f.code = 'SOC2'
ON CONFLICT (framework_id, control_id) DO NOTHING;

-- ============================================================================
-- GDPR Controls
-- ============================================================================
INSERT INTO authz.compliance_controls (framework_id, control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
SELECT f.id, c.control_id, c.title, c.description, c.severity, c.category, c.check_config::JSONB, c.auto_fix_config::JSONB, c.remediation
FROM authz.compliance_frameworks f
CROSS JOIN (VALUES
    ('Art.5(1)(f)', 'Integrity and Confidentiality', 'Personal data must be processed in a manner that ensures security', 'critical', 'data_protection',
     '{"check_type": "has_obligation", "obligation_type": "encryption"}', NULL, 'Ensure data is encrypted in transit and at rest'),
    ('Art.25', 'Data Protection by Design', 'Implement appropriate technical measures to ensure data protection principles', 'high', 'data_protection',
     '{"check_type": "has_obligation", "obligation_type": "data_masking", "data_types": ["pii"]}', '{"fix_type": "data-masking", "data_types": ["pii"]}', 'Implement data masking for PII'),
    ('Art.32', 'Security of Processing', 'Implement appropriate technical and organizational measures to ensure security', 'critical', 'security',
     '{"check_type": "has_condition", "condition_type": "authentication"}', NULL, 'Implement security measures for data processing'),
    ('Art.30', 'Records of Processing', 'Maintain records of processing activities', 'high', 'audit',
     '{"check_type": "has_obligation", "obligation_type": "audit_logging", "min_level": "standard"}', '{"fix_type": "audit-level", "level": "standard"}', 'Enable audit logging for processing records'),
    ('Art.33', 'Breach Notification', 'Notify supervisory authority of personal data breach within 72 hours', 'high', 'incident',
     '{"check_type": "has_obligation", "obligation_type": "audit_logging", "min_level": "high"}', NULL, 'Enable high-level audit logging for breach detection'),
    ('Art.5(1)(b)', 'Purpose Limitation', 'Personal data collected for specified, explicit purposes', 'medium', 'data_protection',
     '{"check_type": "no_wildcard_resources"}', NULL, 'Limit data access to specific purposes and resources')
) AS c(control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
WHERE f.code = 'GDPR'
ON CONFLICT (framework_id, control_id) DO NOTHING;

-- ============================================================================
-- PCI DSS Controls
-- ============================================================================
INSERT INTO authz.compliance_controls (framework_id, control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
SELECT f.id, c.control_id, c.title, c.description, c.severity, c.category, c.check_config::JSONB, c.auto_fix_config::JSONB, c.remediation
FROM authz.compliance_frameworks f
CROSS JOIN (VALUES
    ('Req-7.1', 'Restrict Access by Business Need', 'Limit access to system components and cardholder data to only those individuals whose job requires such access', 'critical', 'access_control',
     '{"check_type": "no_wildcard_resources", "check_deny_rules": true}', NULL, 'Restrict access to only what is needed'),
    ('Req-7.2', 'Access Control System', 'Establish an access control system for systems components that restricts access based on a user need to know', 'critical', 'access_control',
     '{"check_type": "policy_has_rules", "min_rules": 1, "requires_effect": true}', NULL, 'Implement access control rules'),
    ('Req-8.3', 'MFA for Administrative Access', 'Secure all individual non-console administrative access with multi-factor authentication', 'critical', 'identification',
     '{"check_type": "has_condition", "condition_type": "mfa_required"}', '{"fix_type": "mfa", "methods": ["totp", "webauthn"]}', 'Require MFA for administrative access'),
    ('Req-8.6', 'Session Management', 'Session idle timeout and re-authentication', 'medium', 'access_control',
     '{"check_type": "has_obligation", "obligation_type": "session_timeout", "max_seconds": 900}', '{"fix_type": "session-timeout", "timeout_seconds": 900}', 'Implement 15-minute session timeout'),
    ('Req-10.1', 'Audit Trails', 'Implement audit trails to link all access to system components to each individual user', 'high', 'audit',
     '{"check_type": "has_obligation", "obligation_type": "audit_logging", "min_level": "high"}', '{"fix_type": "audit-level", "level": "high"}', 'Enable comprehensive audit trail logging'),
    ('Req-3.4', 'Render PAN Unreadable', 'Render PAN unreadable anywhere it is stored', 'critical', 'data_protection',
     '{"check_type": "has_obligation", "obligation_type": "data_masking", "data_types": ["pci"]}', '{"fix_type": "data-masking", "data_types": ["pci"]}', 'Implement data masking for PCI data'),
    ('Req-4.1', 'Encryption in Transit', 'Use strong cryptography and security protocols to safeguard sensitive cardholder data during transmission', 'high', 'system_comms',
     '{"check_type": "has_obligation", "obligation_type": "encryption", "in_transit": true}', NULL, 'Encrypt cardholder data in transit')
) AS c(control_id, title, description, severity, category, check_config, auto_fix_config, remediation)
WHERE f.code = 'PCI_DSS'
ON CONFLICT (framework_id, control_id) DO NOTHING;
