"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PolicyStatus } from "@/types/api";

interface PolicyStatusBadgeProps {
  status: PolicyStatus;
}

const statusConfig: Record<PolicyStatus, { label: string; className: string }> = {
  draft: {
    label: "Draft",
    className: "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  in_review: {
    label: "In Review",
    className: "border-blue-500/50 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  },
  approved: {
    label: "Approved",
    className: "border-cyan-500/50 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400",
  },
  active: {
    label: "Active",
    className: "border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400",
  },
  shadow: {
    label: "Shadow",
    className: "border-purple-500/50 bg-purple-500/10 text-purple-700 dark:text-purple-400",
  },
  deprecated: {
    label: "Deprecated",
    className: "border-gray-500/50 bg-gray-500/10 text-gray-700 dark:text-gray-400",
  },
  revoked: {
    label: "Revoked",
    className: "border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-400",
  },
};

export function PolicyStatusBadge({ status }: PolicyStatusBadgeProps) {
  const config = statusConfig[status] ?? { label: status, className: "" };
  return (
    <Badge variant="outline" className={cn(config.className)}>
      {config.label}
    </Badge>
  );
}
