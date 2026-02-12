export interface AuthzClientOptions {
  /** Base URL of the authorization platform API (e.g. http://localhost:8000) */
  apiUrl: string;
  /** Tenant ID for multi-tenant isolation */
  tenantId: string;
  /** Optional bearer token for authentication */
  token?: string;
  /** Request timeout in milliseconds (default: 5000) */
  timeoutMs?: number;
}

export interface CheckRequest {
  subjectId: string;
  resource: string;
  action: string;
  context?: Record<string, string>;
}

export interface CheckResponse {
  allowed: boolean;
  matchedPolicies: string[];
  evaluationMs: number;
}

export interface BatchCheckItem {
  subjectId: string;
  resource: string;
  action: string;
  context?: Record<string, string>;
}

export interface BatchCheckRequest {
  checks: BatchCheckItem[];
}

export interface BatchCheckResponse {
  results: CheckResponse[];
  evaluationMs: number;
}
