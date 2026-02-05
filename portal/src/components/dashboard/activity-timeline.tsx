"use client";

import type { AuditEvent } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { formatDate, truncateId } from "@/lib/utils";

interface ActivityTimelineProps {
  events: AuditEvent[];
}

export function ActivityTimeline({ events }: ActivityTimelineProps) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        No recent activity to display.
      </p>
    );
  }

  return (
    <div className="relative space-y-0">
      {events.map((event) => (
        <div key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
          {/* Vertical line */}
          <div className="absolute left-[7px] top-3 bottom-0 w-px bg-border last:hidden" />

          {/* Dot */}
          <div className="relative z-10 mt-1.5 h-[15px] w-[15px] shrink-0 rounded-full border-2 border-primary bg-background" />

          {/* Content */}
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">
                {event.event_type}
              </span>
              <Badge variant="outline" className="text-xs">
                {event.entity_type}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {truncateId(event.entity_id)}
              <span className="mx-1.5">&middot;</span>
              {formatDate(event.created_at)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
