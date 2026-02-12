"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DecisionEvent } from "@/types/decisions";
import { useState } from "react";
import { DecisionEventDetail } from "./decision-event-detail";

interface DecisionEventTableProps {
  data: DecisionEvent[];
  onLoadMore?: () => void;
  hasMore?: boolean;
}

const decisionColors: Record<string, string> = {
  allow: "border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400",
  deny: "border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-400",
  abstain: "border-yellow-500/50 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  error: "border-orange-500/50 bg-orange-500/10 text-orange-700 dark:text-orange-400",
};

export function DecisionEventTable({ data, onLoadMore, hasMore }: DecisionEventTableProps) {
  const [selected, setSelected] = useState<DecisionEvent | null>(null);

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Decision</TableHead>
              <TableHead>Resource</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead className="text-right">Latency</TableHead>
              <TableHead>Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No decision events found
                </TableCell>
              </TableRow>
            ) : (
              data.map((event) => (
                <TableRow
                  key={event.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setSelected(event)}
                >
                  <TableCell>
                    <Badge variant="outline" className={cn(decisionColors[event.decision])}>
                      {event.decision}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs max-w-[240px] truncate">
                    {event.resource_urn}
                  </TableCell>
                  <TableCell>{event.action}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{event.enforcement_domain}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {event.evaluation_ms.toFixed(1)}ms
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {new Date(event.created_at).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button variant="outline" onClick={onLoadMore}>
            Load more
          </Button>
        </div>
      )}

      {selected && (
        <DecisionEventDetail
          event={selected}
          open={!!selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
