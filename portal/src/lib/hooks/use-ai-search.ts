"use client";

import { useMutation } from "@tanstack/react-query";
import type { SearchRequest, SearchResponse } from "@/types/ai";

export function useAISearch() {
  return useMutation({
    mutationFn: async (input: SearchRequest): Promise<SearchResponse> => {
      const res = await fetch("/api/authz/v2/ai/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to search policies");
      }
      return res.json();
    },
  });
}
