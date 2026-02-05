"use client";

import { useMutation } from "@tanstack/react-query";
import type { OptimizeRequest, OptimizationReport } from "@/types/ai";

export function useAIOptimize() {
  return useMutation({
    mutationFn: async (input: OptimizeRequest): Promise<OptimizationReport> => {
      const res = await fetch("/api/authz/v2/ai/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to optimize policies");
      }
      return res.json();
    },
  });
}
