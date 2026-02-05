export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  DASHBOARD: "/dashboard",
  POLICIES: "/policies",
  POLICY_NEW: "/policies/new",
  POLICY_DETAIL: (id: string) => `/policies/${id}`,
  POLICY_EDIT: (id: string) => `/policies/${id}/edit`,
  ROLES: "/roles",
  ROLE_NEW: "/roles/new",
  ROLE_DETAIL: (id: string) => `/roles/${id}`,
  AUDIT: "/audit",
  USERS: "/users",
  SETTINGS: "/settings",
  AI_HOME: "/ai",
  AI_CHAT: "/ai/chat",
  AI_GENERATE: "/ai/generate",
  COMPLIANCE: "/compliance",
  COMPLIANCE_FRAMEWORK: (code: string) => `/compliance/${code}`,
  COMPLIANCE_VALIDATION: (id: string) => `/compliance/validations/${id}`,
  COMPLIANCE_DOCUMENTS: "/compliance/documents",
  COMPLIANCE_DATA_GOVERNANCE: "/compliance/data-governance",
  ANALYTICS: "/analytics",
  ANALYTICS_PERFORMANCE: "/analytics/performance",
  ANALYTICS_SECURITY: "/analytics/security",
  ANALYTICS_ANOMALIES: "/analytics/anomalies",
} as const;

export const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:8000";

export const ROLE_DISPLAY_NAMES: Record<string, string> = {
  "Portal:Owner": "Owner",
  "Portal:Admin": "Admin",
  "Portal:Approver": "Approver",
  "Portal:Auditor": "Auditor",
  "Portal:Developer": "Developer",
  "Portal:Support": "Support",
  "Portal:Viewer": "Viewer",
};

export const POLICY_TYPES = [
  { value: "access", label: "Access" },
  { value: "approval", label: "Approval" },
  { value: "constraint", label: "Constraint" },
  { value: "delegation", label: "Delegation" },
] as const;

export const POLICY_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
] as const;
