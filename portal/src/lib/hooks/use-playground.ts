"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  runSimulation,
  runImpactAnalysis,
  saveSession,
  loadSession,
  getPolicyVersions,
  getPolicyVersion,
  getPolicyDiff,
  rollbackPolicy,
} from "@/lib/api/playground";
import type { PlaygroundScenario } from "@/types/playground";

export function useSimulation() {
  return useMutation({
    mutationFn: ({
      policyYaml,
      scenarios,
    }: {
      policyYaml: string;
      scenarios: PlaygroundScenario[];
    }) => runSimulation(policyYaml, scenarios),
  });
}

export function useImpactAnalysis() {
  return useMutation({
    mutationFn: ({
      policyId,
      proposedYaml,
      scenarios,
    }: {
      policyId: string;
      proposedYaml: string;
      scenarios: PlaygroundScenario[];
    }) => runImpactAnalysis(policyId, proposedYaml, scenarios),
  });
}

export function useSaveSession() {
  return useMutation({
    mutationFn: saveSession,
  });
}

export function useLoadSession(sessionId: string) {
  return useQuery({
    queryKey: ["playground-session", sessionId],
    queryFn: () => loadSession(sessionId),
    enabled: !!sessionId,
  });
}

export function usePolicyVersions(policyId: string) {
  return useQuery({
    queryKey: ["policy-versions", policyId],
    queryFn: () => getPolicyVersions(policyId),
    enabled: !!policyId,
  });
}

export function usePolicyVersion(policyId: string, version: number) {
  return useQuery({
    queryKey: ["policy-version", policyId, version],
    queryFn: () => getPolicyVersion(policyId, version),
    enabled: !!policyId && version > 0,
  });
}

export function usePolicyDiff(policyId: string, from: number, to: number) {
  return useQuery({
    queryKey: ["policy-diff", policyId, from, to],
    queryFn: () => getPolicyDiff(policyId, from, to),
    enabled: !!policyId && from > 0 && to > 0 && from !== to,
  });
}

export function useRollbackPolicy() {
  return useMutation({
    mutationFn: ({
      policyId,
      targetVersion,
      createdBy,
      changeNotes,
    }: {
      policyId: string;
      targetVersion: number;
      createdBy: string;
      changeNotes?: string;
    }) => rollbackPolicy(policyId, targetVersion, createdBy, changeNotes),
  });
}
