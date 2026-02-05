"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface TopDeniedResourcesTableProps {
  resources: Array<{ resource: string; count: number }>;
}

export function TopDeniedResourcesTable({ resources }: TopDeniedResourcesTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Denied Resources</CardTitle>
      </CardHeader>
      <CardContent>
        {resources.length === 0 ? (
          <p className="text-sm text-muted-foreground">No denied resources recorded.</p>
        ) : (
          <div className="space-y-2">
            {resources.map((r, i) => (
              <div
                key={r.resource || i}
                className="flex items-center justify-between p-2 rounded-md hover:bg-muted"
              >
                <span className="text-sm font-medium truncate max-w-[70%]">
                  {r.resource || "Unknown"}
                </span>
                <span className="text-sm font-bold text-red-500">{r.count}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
