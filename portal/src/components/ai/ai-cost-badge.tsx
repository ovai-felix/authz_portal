"use client";

import type { TokenUsage } from "@/types/ai";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AiCostBadgeProps {
  usage: TokenUsage;
}

function formatTokens(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function costColor(cost: number): string {
  if (cost >= 0.1) return "border-red-500/50 text-red-600";
  if (cost >= 0.01) return "border-orange-500/50 text-orange-600";
  return "border-green-500/50 text-green-600";
}

export function AiCostBadge({ usage }: AiCostBadgeProps) {
  if (usage.cached) {
    return (
      <Badge variant="outline" className="border-blue-500/50 text-blue-600 text-xs font-normal">
        cached
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-normal", costColor(usage.estimated_cost_usd))}
    >
      ${usage.estimated_cost_usd.toFixed(4)} | {formatTokens(usage.total_tokens)} tokens
    </Badge>
  );
}
