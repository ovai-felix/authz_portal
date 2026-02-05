"use client";

import { useMutation } from "@tanstack/react-query";
import type { GenerateRequest, GenerateResponse } from "@/types/ai";

export function useAIGenerate() {
  return useMutation({
    mutationFn: async (input: GenerateRequest): Promise<GenerateResponse> => {
      const res = await fetch("/api/authz/v2/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to generate policy");
      }
      return res.json();
    },
  });
}
