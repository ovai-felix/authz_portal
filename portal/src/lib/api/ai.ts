import { apiGet, apiPost, apiDelete } from "./client";
import type {
  GenerateRequest,
  GenerateResponse,
  OptimizeRequest,
  OptimizationReport,
  SearchRequest,
  SearchResponse,
  ChatSession,
} from "@/types/ai";

export async function generatePolicy(
  input: GenerateRequest
): Promise<GenerateResponse> {
  return apiPost<GenerateResponse>("/authz/v2/ai/generate", input);
}

export async function optimizePolicies(
  input: OptimizeRequest
): Promise<OptimizationReport> {
  return apiPost<OptimizationReport>("/authz/v2/ai/optimize", input);
}

export async function searchPolicies(
  input: SearchRequest
): Promise<SearchResponse> {
  return apiPost<SearchResponse>("/authz/v2/ai/search", input);
}

export async function getChatSession(
  sessionId: string
): Promise<ChatSession> {
  return apiGet<ChatSession>(`/authz/v2/ai/chat/sessions/${sessionId}`);
}

export async function deleteChatSession(
  sessionId: string
): Promise<void> {
  return apiDelete<void>(`/authz/v2/ai/chat/sessions/${sessionId}`);
}

// AI Debug
export interface DebugDecisionInput {
  policy_yaml: string;
  scenario: {
    name: string;
    resource: string;
    action: string;
    attributes?: Record<string, string>;
  };
  decision: {
    allowed: boolean;
    reason: string;
    trace: Array<{ phase: string; allowed: boolean; reason: string; duration_us?: number }>;
  };
}

export interface DebugDecisionResponse {
  explanation: string;
  key_factors: string[];
  suggestions: string[];
}

export async function debugDecision(
  input: DebugDecisionInput
): Promise<DebugDecisionResponse> {
  return apiPost<DebugDecisionResponse>("/authz/v2/ai/debug", input);
}
