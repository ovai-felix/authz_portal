export interface ComplianceFramework {
  id: string;
  code: string;
  name: string;
  version: string;
  description: string | null;
  category: string;
}

export interface ComplianceValidation {
  id: string;
  policy_id: string;
  framework_code: string;
  framework_name: string;
  score: number;
  compliant: boolean;
  total_controls: number;
  passed_controls: number;
  failed_controls: number;
  definition_yaml?: string;
  findings?: ComplianceFinding[];
  created_at: string;
}

export interface ComplianceFinding {
  id: string;
  control_id: string;
  control_title: string;
  severity: "critical" | "high" | "medium" | "low";
  status: "pass" | "fail" | "warning" | "not_applicable";
  message: string;
  remediation: string | null;
  auto_fixable: boolean;
  fix_type: string | null;
}

export interface ComplianceScore {
  framework_code: string;
  framework_name: string;
  latest_score: number;
  compliant: boolean;
  last_validated: string;
  validation_count: number;
}

export interface ComplianceScoreHistory {
  framework_code: string;
  framework_name: string;
  score: number;
  compliant: boolean;
  recorded_at: string;
}

export interface AutoFixResult {
  id: string;
  policy_id: string;
  fix_type: string;
  control_id: string;
  fixed: boolean;
  description: string;
  original_yaml: string;
  fixed_yaml: string;
  created_at: string;
}

export interface AutoFixAllResult {
  policy_id: string;
  original_yaml: string;
  fixed_yaml: string;
  fixes_applied: Array<{
    fix_type: string;
    control_id: string;
    fixed: boolean;
    description: string;
  }>;
  total_fixes: number;
}

export interface ValidateAllResult {
  policy_id: string;
  results: Array<{
    id: string;
    framework_code: string;
    framework_name: string;
    score: number;
    compliant: boolean;
    total_controls: number;
    passed_controls: number;
    failed_controls: number;
    findings_summary: {
      critical: number;
      high: number;
      medium: number;
      low: number;
    };
  }>;
}

export interface RetentionPolicy {
  id: string;
  tenant_id: string;
  entity_type: string;
  retention_days: number;
  archive_after_days: number | null;
  delete_after_archive: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface DataClassification {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  classification: "public" | "internal" | "confidential" | "pii" | "phi" | "pci";
  tagged_by: string | null;
  created_at: string;
}

export interface AuditDocument {
  id: string;
  title: string;
  document_type: string;
  framework_code: string | null;
  content?: Record<string, unknown>;
  created_at: string;
}
