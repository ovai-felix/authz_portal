"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DecisionEvent } from "@/types/decisions";

interface DecisionEventDetailProps {
  event: DecisionEvent;
  open: boolean;
  onClose: () => void;
}

const decisionColors: Record<string, string> = {
  allow: "border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400",
  deny: "border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-400",
  abstain: "border-yellow-500/50 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  error: "border-orange-500/50 bg-orange-500/10 text-orange-700 dark:text-orange-400",
};

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 py-1.5 border-b last:border-0">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="text-sm break-all">{value}</span>
    </div>
  );
}

export function DecisionEventDetail({ event, open, onClose }: DecisionEventDetailProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Decision Event
            <Badge variant="outline" className={cn(decisionColors[event.decision])}>
              {event.decision}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-0">
          <DetailRow label="Decision ID" value={<code className="text-xs">{event.decision_id}</code>} />
          <DetailRow label="Resource URN" value={<code className="text-xs">{event.resource_urn}</code>} />
          <DetailRow label="Action" value={event.action} />
          <DetailRow label="Principal Hash" value={<code className="text-xs">{event.principal_hash}</code>} />
          {event.policy_urn && (
            <DetailRow label="Policy URN" value={<code className="text-xs">{event.policy_urn}</code>} />
          )}
          <DetailRow label="Domain" value={<Badge variant="secondary">{event.enforcement_domain}</Badge>} />
          {event.enforcement_point && (
            <DetailRow label="Enforcement Point" value={event.enforcement_point} />
          )}
          <DetailRow label="Latency" value={`${event.evaluation_ms.toFixed(2)}ms`} />
          {event.caller_type && <DetailRow label="Caller Type" value={event.caller_type} />}
          {event.sdk_version && <DetailRow label="SDK Version" value={event.sdk_version} />}
          <DetailRow label="Timestamp" value={new Date(event.created_at).toLocaleString()} />
        </div>

        {event.trace && event.trace.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-medium mb-2">Evaluation Trace</h4>
            <pre className="text-xs bg-muted p-3 rounded-md overflow-auto max-h-48">
              {JSON.stringify(event.trace, null, 2)}
            </pre>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
