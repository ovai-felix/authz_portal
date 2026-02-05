"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { AuditEvent } from "@/types/api";
import type { PaginatedResponse } from "@/types/pagination";

export interface AuditFilters {
  entity_type?: string;
  entity_id?: string;
  event_type?: string;
  from?: string;
  to?: string;
}

async function fetchAuditEvents(
  filters: AuditFilters,
  cursor?: string
): Promise<PaginatedResponse<AuditEvent>> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  if (filters.entity_type) params.set("entity_type", filters.entity_type);
  if (filters.entity_id) params.set("entity_id", filters.entity_id);
  if (filters.event_type) params.set("event_type", filters.event_type);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  params.set("size", "25");

  const res = await fetch(`/api/authz/v2/audit/events?${params}`);
  if (!res.ok) throw new Error("Failed to fetch audit events");
  return res.json();
}

export function useAuditEvents(filters: AuditFilters = {}) {
  return useInfiniteQuery({
    queryKey: ["audit-events", filters],
    queryFn: ({ pageParam }) => fetchAuditEvents(filters, pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_more ? lastPage.pagination.next_cursor : undefined,
  });
}
