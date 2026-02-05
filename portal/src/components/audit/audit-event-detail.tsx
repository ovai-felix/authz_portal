"use client";

import { AuditEvent } from "@/types/api";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { AuditHashIndicator } from "./audit-hash-indicator";

interface AuditEventDetailProps {
  event: AuditEvent;
}

export function AuditEventDetail({ event }: AuditEventDetailProps) {
  return (
    <Card className="mx-4 my-2 p-4">
      <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm md:grid-cols-3">
        <div>
          <span className="font-medium text-muted-foreground">Event ID</span>
          <p className="mt-0.5 font-mono text-xs break-all">{event.id}</p>
        </div>
        <div>
          <span className="font-medium text-muted-foreground">Entity Type</span>
          <p className="mt-0.5">
            <Badge variant="outline">{event.entity_type}</Badge>
          </p>
        </div>
        <div>
          <span className="font-medium text-muted-foreground">Entity ID</span>
          <p className="mt-0.5 font-mono text-xs break-all">{event.entity_id}</p>
        </div>
        <div>
          <span className="font-medium text-muted-foreground">Event Type</span>
          <p className="mt-0.5">{event.event_type}</p>
        </div>
        <div>
          <span className="font-medium text-muted-foreground">Hash</span>
          <div className="mt-0.5 flex items-center gap-2">
            <AuditHashIndicator hash={event.hash} prevHash={event.prev_hash} />
            <span className="font-mono text-xs break-all">{event.hash}</span>
          </div>
        </div>
        <div>
          <span className="font-medium text-muted-foreground">Prev Hash</span>
          <p className="mt-0.5 font-mono text-xs break-all">
            {event.prev_hash ?? "None (genesis)"}
          </p>
        </div>
        <div>
          <span className="font-medium text-muted-foreground">Created At</span>
          <p className="mt-0.5">{formatDate(event.created_at)}</p>
        </div>
      </div>

      <Separator className="my-4" />

      <div>
        <span className="text-sm font-medium text-muted-foreground">Payload</span>
        <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">
          {JSON.stringify(event.payload, null, 2)}
        </pre>
      </div>
    </Card>
  );
}
