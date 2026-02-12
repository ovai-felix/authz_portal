"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchTemplates, fetchTemplate } from "@/lib/api/templates";

export function useTemplates(opts?: { category?: string; search?: string }) {
  return useQuery({
    queryKey: ["templates", opts],
    queryFn: () => fetchTemplates(opts),
  });
}

export function useTemplate(id: string) {
  return useQuery({
    queryKey: ["template", id],
    queryFn: () => fetchTemplate(id),
    enabled: !!id,
  });
}
