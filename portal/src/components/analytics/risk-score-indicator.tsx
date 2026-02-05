"use client";

import { cn } from "@/lib/utils";

interface RiskScoreIndicatorProps {
  score: number;
  size?: "sm" | "md" | "lg";
}

export function RiskScoreIndicator({ score, size = "md" }: RiskScoreIndicatorProps) {
  const color =
    score >= 80 ? "text-red-500 bg-red-50" :
    score >= 60 ? "text-orange-500 bg-orange-50" :
    score >= 40 ? "text-yellow-500 bg-yellow-50" :
    "text-green-500 bg-green-50";

  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-12 h-12 text-sm",
    lg: "w-16 h-16 text-lg",
  };

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold",
        color,
        sizeClasses[size]
      )}
    >
      {score}
    </div>
  );
}
