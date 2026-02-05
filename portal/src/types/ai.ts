// ── Token / Cost ──
export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
  model: string;
  cached: boolean;
}

// ── Generation ──
export interface GenerateRequest {
  description: string;
  policy_type: "access" | "approval" | "constraint" | "delegation";
  constraints?: string;
  include_context?: boolean;
}

export interface GenerateResponse {
  definition_yaml: string;
  confidence: number;
  explanation: string;
  issues: string | null;
  usage: TokenUsage;
}

// ── Chat ──
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  message: string;
  session_id?: string;
}

export interface ChatSession {
  session_id: string;
  tenant_id: string;
  user_id: string;
  messages: ChatMessage[];
  created_at: string | null;
}

export interface ChatStreamEvent {
  event: "token" | "done" | "error" | "session";
  data: string;
}

// ── Optimization ──
export interface OptimizeRequest {
  policy_ids?: string[];
  policies_yaml?: string[];
}

export interface Redundancy {
  description: string;
  policy_ids: string[];
  recommendation: string;
}

export interface Conflict {
  description: string;
  policy_ids: string[];
  severity: "low" | "medium" | "high" | "critical";
  recommendation: string;
}

export interface Suggestion {
  description: string;
  category: "security" | "performance" | "clarity" | "compliance";
  priority: "low" | "medium" | "high";
  affected_policies: string[];
}

export interface OptimizationReport {
  risk_score: number;
  redundancies: Redundancy[];
  conflicts: Conflict[];
  suggestions: Suggestion[];
  usage: TokenUsage;
}

// ── Search ──
export interface SearchRequest {
  query: string;
  min_score?: number;
  limit?: number;
}

export interface SearchResult {
  policy_id: string;
  policy_name: string;
  policy_type: string;
  score: number;
  snippet: string;
}

export interface SearchResponse {
  results: SearchResult[];
  query: string;
  total: number;
}

export interface EmbedRequest {
  policy_ids?: string[];
  reindex_all?: boolean;
}
