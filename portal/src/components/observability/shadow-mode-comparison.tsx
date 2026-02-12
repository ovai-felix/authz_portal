"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ShadowModeComparisonProps {
  activePolicies: number;
  shadowPolicies: number;
  shadowComparisons: number;
  consistencyRate: number;
}

export function ShadowModeComparison({
  activePolicies,
  shadowPolicies,
  shadowComparisons,
  consistencyRate,
}: ShadowModeComparisonProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Shadow Mode
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-2xl font-bold">{activePolicies}</div>
            <div className="text-xs text-muted-foreground">Active Policies</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-600">{shadowPolicies}</div>
            <div className="text-xs text-muted-foreground">Shadow Policies</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{shadowComparisons.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Comparisons</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">{consistencyRate}%</div>
            <div className="text-xs text-muted-foreground">Match Rate</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
