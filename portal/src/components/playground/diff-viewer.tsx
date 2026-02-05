"use client";

import type { DiffResult } from "@/types/playground";

interface DiffViewerProps {
  diff: DiffResult | null;
  isLoading?: boolean;
}

const changeTypeColors: Record<string, string> = {
  added: "bg-green-100 text-green-800",
  removed: "bg-red-100 text-red-800",
  changed: "bg-yellow-100 text-yellow-800",
};

export function DiffViewer({ diff, isLoading }: DiffViewerProps) {
  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        Loading diff...
      </div>
    );
  }

  if (!diff) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        Select two versions to compare.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">
          Version {diff.from_version} → {diff.to_version}
        </h3>
        <span className="text-sm text-muted-foreground">{diff.summary}</span>
      </div>

      {/* Structural changes */}
      {diff.structural_changes.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Structural Changes</h4>
          <div className="space-y-1">
            {diff.structural_changes.map((change, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded border p-2 text-sm"
              >
                <span
                  className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                    changeTypeColors[change.type] ?? ""
                  }`}
                >
                  {change.type}
                </span>
                <code className="font-mono text-xs">{change.path}</code>
                {change.old_value !== undefined && (
                  <span className="text-muted-foreground">
                    was: <code className="text-xs">{String(change.old_value)}</code>
                  </span>
                )}
                {change.new_value !== undefined && (
                  <span className="text-muted-foreground">
                    now: <code className="text-xs">{String(change.new_value)}</code>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Text diff */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium">Unified Diff</h4>
        <pre className="max-h-96 overflow-auto rounded-md border bg-muted p-4 font-mono text-xs">
          {diff.text_diff.split("\n").map((line, idx) => {
            let className = "";
            if (line.startsWith("+") && !line.startsWith("+++")) {
              className = "text-green-700 bg-green-50";
            } else if (line.startsWith("-") && !line.startsWith("---")) {
              className = "text-red-700 bg-red-50";
            } else if (line.startsWith("@@")) {
              className = "text-blue-700 bg-blue-50";
            }
            return (
              <div key={idx} className={className}>
                {line}
              </div>
            );
          })}
        </pre>
      </div>
    </div>
  );
}
