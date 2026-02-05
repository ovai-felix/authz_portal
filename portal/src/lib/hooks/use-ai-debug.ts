"use client";

import { useMutation } from "@tanstack/react-query";
import { debugDecision, type DebugDecisionInput } from "@/lib/api/ai";

export function useAIDebug() {
  return useMutation({
    mutationFn: (input: DebugDecisionInput) => debugDecision(input),
  });
}
