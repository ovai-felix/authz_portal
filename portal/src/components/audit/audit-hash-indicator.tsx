"use client";

import { cn } from "@/lib/utils";

interface AuditHashIndicatorProps {
  hash: string;
  prevHash: string | null;
}

export function AuditHashIndicator({ hash, prevHash }: AuditHashIndicatorProps) {
  const isGenesis = prevHash === null;

  return (
    <span className="inline-flex items-center gap-1.5" title={isGenesis ? "Genesis" : "Chained"}>
      <span
        className={cn(
          "inline-block h-2 w-2 rounded-full",
          isGenesis ? "bg-green-500" : "bg-green-500"
        )}
      />
      <span className="text-xs text-muted-foreground">
        {isGenesis ? "Genesis" : "Chained"}
      </span>
    </span>
  );
}
