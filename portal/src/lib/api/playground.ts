import type {
  PlaygroundScenario,
  SimulateResponse,
  ImpactAnalysisResponse,
  PlaygroundSession,
  PolicyVersionSummary,
  PolicyVersionDetail,
  DiffResult,
} from "@/types/playground";

async function playgroundFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Request failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function runSimulation(
  policyYaml: string,
  scenarios: PlaygroundScenario[]
): Promise<SimulateResponse> {
  return playgroundFetch<SimulateResponse>("/authz/v2/simulate", {
    method: "POST",
    body: JSON.stringify({ policy_yaml: policyYaml, scenarios }),
  });
}

export async function runImpactAnalysis(
  policyId: string,
  proposedYaml: string,
  scenarios: PlaygroundScenario[]
): Promise<ImpactAnalysisResponse> {
  return playgroundFetch<ImpactAnalysisResponse>("/authz/v2/simulate/impact", {
    method: "POST",
    body: JSON.stringify({ policy_id: policyId, proposed_yaml: proposedYaml, scenarios }),
  });
}

export async function saveSession(session: {
  id: string;
  policy_yaml: string;
  scenarios: PlaygroundScenario[];
  results?: unknown[];
  active_tab: string;
  ttl?: string;
}): Promise<{ id: string; expires_at: string }> {
  return playgroundFetch("/authz/v2/playground/sessions", {
    method: "POST",
    body: JSON.stringify(session),
  });
}

export async function loadSession(sessionId: string): Promise<PlaygroundSession> {
  return playgroundFetch<PlaygroundSession>(
    `/authz/v2/playground/sessions/${sessionId}`
  );
}

export async function deleteSession(sessionId: string): Promise<void> {
  return playgroundFetch(`/authz/v2/playground/sessions/${sessionId}`, {
    method: "DELETE",
  });
}

export async function getPolicyVersions(policyId: string): Promise<{ data: PolicyVersionSummary[] }> {
  return playgroundFetch<{ data: PolicyVersionSummary[] }>(
    `/authz/v2/policies/${policyId}/versions`
  );
}

export async function getPolicyVersion(policyId: string, version: number): Promise<PolicyVersionDetail> {
  return playgroundFetch<PolicyVersionDetail>(
    `/authz/v2/policies/${policyId}/versions/${version}`
  );
}

export async function getPolicyDiff(policyId: string, from: number, to: number): Promise<DiffResult> {
  return playgroundFetch<DiffResult>(
    `/authz/v2/policies/${policyId}/diff?from=${from}&to=${to}`
  );
}

export async function rollbackPolicy(
  policyId: string,
  targetVersion: number,
  createdBy: string,
  changeNotes?: string
): Promise<PolicyVersionDetail> {
  return playgroundFetch<PolicyVersionDetail>(
    `/authz/v2/policies/${policyId}/rollback`,
    {
      method: "POST",
      body: JSON.stringify({
        target_version: targetVersion,
        created_by: createdBy,
        change_notes: changeNotes,
      }),
    }
  );
}
