"use client";

import { useState } from "react";
import { AuditFilters, useAuditEvents } from "@/lib/hooks/use-audit";
import { AuditFiltersBar } from "@/components/audit/audit-filters";
import { AuditEventTable } from "@/components/audit/audit-event-table";
import { auditEventColumns } from "@/components/audit/audit-event-columns";
import { Skeleton } from "@/components/ui/skeleton";
import { AuditEvent } from "@/types/api";

export default function AuditPage() {
  const [filters, setFilters] = useState<AuditFilters>({});
  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
  } = useAuditEvents(filters);

  const events: AuditEvent[] =
    data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit Log</h1>
        <p className="text-muted-foreground">
          View authorization audit events
        </p>
      </div>

      <AuditFiltersBar filters={filters} onFilterChange={setFilters} />

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <AuditEventTable
          columns={auditEventColumns}
          data={events}
          onLoadMore={() => fetchNextPage()}
          hasMore={hasNextPage}
        />
      )}
    </div>
  );
}
