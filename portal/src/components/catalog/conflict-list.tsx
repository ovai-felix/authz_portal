"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface PolicyConflict {
  id: string;
  policy_a_urn: string;
  policy_b_urn: string;
  conflict_type: string;
  severity: string;
  description: string | null;
  resolved: boolean;
  created_at: string;
}

const severityColors: Record<string, string> = {
  low: "border-gray-500/50 bg-gray-500/10 text-gray-700 dark:text-gray-400",
  medium: "border-yellow-500/50 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  high: "border-orange-500/50 bg-orange-500/10 text-orange-700 dark:text-orange-400",
  critical: "border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-400",
};

export function ConflictList({ conflicts }: { conflicts: PolicyConflict[] }) {
  const queryClient = useQueryClient();

  const resolveMutation = useMutation({
    mutationFn: async (conflictId: string) => {
      const res = await fetch(`/api/authz/v2/compliance/conflicts/${conflictId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolved_by: "00000000-0000-0000-0000-000000000000" }),
      });
      if (!res.ok) throw new Error("Failed to resolve conflict");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conflicts"] }),
  });

  if (conflicts.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-12">
        No unresolved conflicts detected
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {conflicts.map((conflict) => (
        <Card key={conflict.id}>
          <CardContent className="flex items-start justify-between pt-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={cn(severityColors[conflict.severity])}>
                  {conflict.severity}
                </Badge>
                <Badge variant="secondary">{conflict.conflict_type}</Badge>
              </div>
              <p className="text-sm">{conflict.description}</p>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span className="font-mono">{conflict.policy_a_urn}</span>
                <span>vs</span>
                <span className="font-mono">{conflict.policy_b_urn}</span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={resolveMutation.isPending}
              onClick={() => resolveMutation.mutate(conflict.id)}
            >
              Resolve
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
