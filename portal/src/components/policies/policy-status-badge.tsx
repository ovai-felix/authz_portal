"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PolicyStatusBadgeProps {
  status: "draft" | "active";
}

export function PolicyStatusBadge({ status }: PolicyStatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        status === "draft" &&
          "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        status === "active" &&
          "border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400"
      )}
    >
      {status === "draft" ? "Draft" : "Active"}
    </Badge>
  );
}
