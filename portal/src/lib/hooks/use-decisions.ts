"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchDecisionEvents, DecisionFilters } from "@/lib/api/decisions";

export function useDecisionEvents(filters: DecisionFilters = {}) {
  return useInfiniteQuery({
    queryKey: ["decision-events", filters],
    queryFn: ({ pageParam }) => fetchDecisionEvents(filters, pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_more ? lastPage.pagination.next_cursor : undefined,
  });
}
