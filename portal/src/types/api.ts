export type PolicyStatus = "draft" | "in_review" | "approved" | "active" | "shadow" | "deprecated" | "revoked";

export interface Policy {
  id: string;
  tenant_id: string;
  type: "access" | "approval" | "constraint" | "delegation";
  name: string;
  status: PolicyStatus;
  hash: string;
  current_version: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  current_version_detail?: PolicyVersion | null;
}

export interface PolicyVersion {
  id: string;
  version: number;
  definition_yaml: string;
  change_notes: string | null;
  hash: string;
  approved_by: string | null;
  approved_at: string | null;
  created_by: string;
  created_at: string;
  revision: number;
}

export interface Role {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Assignment {
  id: string;
  user_id: string;
  role_id: string;
  assignment_type: "permanent" | "temporary";
  expires_at: string | null;
  granted_by: string;
  created_at: string;
}

export interface AuditEvent {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  hash: string;
  prev_hash: string | null;
  created_at: string;
}

export interface RolePermission {
  permission_id: string;
  scope: string;
  created_at: string;
}

export interface CreatePolicyInput {
  name: string;
  type: "access" | "approval" | "constraint" | "delegation";
  definition_yaml: string;
  change_notes?: string;
  created_by: string;
}

export interface UpdatePolicyDraftInput {
  definition_yaml: string;
  change_notes?: string;
  expected_hash: string;
  updated_by: string;
}

export interface PublishPolicyInput {
  approved_by: string;
}

export interface CreateRoleInput {
  name: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateRoleInput {
  name?: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface AssignRoleInput {
  user_id: string;
  role_id: string;
  assignment_type?: "permanent" | "temporary";
  expires_at?: string;
  granted_by: string;
}

export interface RemoveAssignmentInput {
  user_id: string;
  role_id: string;
}
