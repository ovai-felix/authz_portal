import { apiGet, apiPost, apiPut } from "./client";
import type {
  ComplianceFramework,
  ComplianceValidation,
  ComplianceScore,
  ComplianceScoreHistory,
  AutoFixResult,
  AutoFixAllResult,
  ValidateAllResult,
  RetentionPolicy,
  DataClassification,
  AuditDocument,
} from "@/types/compliance";
import type { PaginatedResponse } from "@/types/pagination";

export async function listFrameworks(): Promise<{ data: ComplianceFramework[] }> {
  return apiGet<{ data: ComplianceFramework[] }>("/authz/v2/compliance/frameworks");
}

export async function validatePolicy(input: {
  policy_id: string;
  framework_code: string;
  definition_yaml: string;
  validated_by?: string;
}): Promise<ComplianceValidation> {
  return apiPost<ComplianceValidation>("/authz/v2/compliance/validate", input);
}

export async function validatePolicyAll(input: {
  policy_id: string;
  definition_yaml: string;
  validated_by?: string;
}): Promise<ValidateAllResult> {
  return apiPost<ValidateAllResult>("/authz/v2/compliance/validate-all", input);
}

export async function listValidations(params?: {
  cursor?: string;
  size?: number;
  policy_id?: string;
  framework_code?: string;
}): Promise<PaginatedResponse<ComplianceValidation>> {
  return apiGet<PaginatedResponse<ComplianceValidation>>("/authz/v2/compliance/validations", params as Record<string, string | number | undefined>);
}

export async function getValidation(validationId: string): Promise<ComplianceValidation> {
  return apiGet<ComplianceValidation>(`/authz/v2/compliance/validations/${validationId}`);
}

export async function getScores(params?: {
  policy_id?: string;
  framework_code?: string;
}): Promise<{ data: ComplianceScore[] }> {
  return apiGet<{ data: ComplianceScore[] }>("/authz/v2/compliance/scores", params as Record<string, string | number | undefined>);
}

export async function getScoreHistory(params?: {
  policy_id?: string;
  framework_code?: string;
  days?: number;
}): Promise<{ data: ComplianceScoreHistory[] }> {
  return apiGet<{ data: ComplianceScoreHistory[] }>("/authz/v2/compliance/scores/history", params as Record<string, string | number | undefined>);
}

export async function applyAutoFix(input: {
  policy_id: string;
  definition_yaml: string;
  fix_type: string;
  control_id: string;
  applied_by?: string;
}): Promise<AutoFixResult> {
  return apiPost<AutoFixResult>("/authz/v2/compliance/auto-fix", input);
}

export async function applyAutoFixAll(input: {
  policy_id: string;
  definition_yaml: string;
  framework_code?: string;
  applied_by?: string;
}): Promise<AutoFixAllResult> {
  return apiPost<AutoFixAllResult>("/authz/v2/compliance/auto-fix-all", input);
}

export async function listRetentionPolicies(): Promise<{ data: RetentionPolicy[] }> {
  return apiGet<{ data: RetentionPolicy[] }>("/authz/v2/compliance/retention-policies");
}

export async function createRetentionPolicy(input: {
  entity_type: string;
  retention_days: number;
  archive_after_days?: number;
  delete_after_archive?: boolean;
}): Promise<RetentionPolicy> {
  return apiPost<RetentionPolicy>("/authz/v2/compliance/retention-policies", input);
}

export async function listDataClassifications(params?: {
  entity_type?: string;
  classification?: string;
}): Promise<{ data: DataClassification[] }> {
  return apiGet<{ data: DataClassification[] }>("/authz/v2/compliance/data-classifications", params as Record<string, string | number | undefined>);
}

export async function createDataClassification(input: {
  entity_type: string;
  entity_id: string;
  classification: string;
}): Promise<DataClassification> {
  return apiPost<DataClassification>("/authz/v2/compliance/data-classifications", input);
}

export async function generateDocument(input: {
  title: string;
  document_type: string;
  framework_code?: string;
}): Promise<AuditDocument> {
  return apiPost<AuditDocument>("/authz/v2/compliance/documents/generate", input);
}

export async function listDocuments(params?: {
  cursor?: string;
  size?: number;
}): Promise<PaginatedResponse<AuditDocument>> {
  return apiGet<PaginatedResponse<AuditDocument>>("/authz/v2/compliance/documents", params as Record<string, string | number | undefined>);
}
