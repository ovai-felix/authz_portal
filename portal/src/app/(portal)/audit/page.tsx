"use client";

import { useState } from "react";
import { AuditFilters, useAuditEvents } from "@/lib/hooks/use-audit";
import { AuditFiltersBar } from "@/components/audit/audit-filters";
import { AuditEventTable } from "@/components/audit/audit-event-table";
import { auditEventColumns } from "@/components/audit/audit-event-columns";
import { DecisionEventTable } from "@/components/audit/decision-event-table";
import { useDecisionEvents } from "@/lib/hooks/use-decisions";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AuditEvent } from "@/types/api";
import type { DecisionEvent } from "@/types/decisions";

export default function AuditPage() {
  const [filters, setFilters] = useState<AuditFilters>({});
  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
  } = useAuditEvents(filters);

  const {
    data: decisionData,
    isLoading: decisionsLoading,
    fetchNextPage: fetchNextDecisions,
    hasNextPage: hasNextDecisions,
  } = useDecisionEvents({});

  const events: AuditEvent[] =
    data?.pages.flatMap((page) => page.data) ?? [];

  const decisions: DecisionEvent[] =
    decisionData?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit Log</h1>
        <p className="text-muted-foreground">
          View authorization audit events and decision logs
        </p>
      </div>

      <Tabs defaultValue="events">
        <TabsList>
          <TabsTrigger value="events">Audit Events</TabsTrigger>
          <TabsTrigger value="decisions">Decision Events</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="space-y-4">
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
        </TabsContent>

        <TabsContent value="decisions" className="space-y-4">
          {decisionsLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <DecisionEventTable
              data={decisions}
              onLoadMore={() => fetchNextDecisions()}
              hasMore={hasNextDecisions}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
