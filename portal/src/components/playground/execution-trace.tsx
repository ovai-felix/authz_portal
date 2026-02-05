"use client";

import { usePlaygroundStore } from "@/lib/stores/playground-store";

const phaseColors: Record<string, { bg: string; text: string; border: string }> = {
  rbac: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  abac: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  final: { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" },
};

export function ExecutionTrace() {
  const { results, selectedResultIndex, setSelectedResultIndex } =
    usePlaygroundStore();

  if (results.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        Run a simulation to see execution traces.
      </div>
    );
  }

  const selectedResult =
    selectedResultIndex !== null ? results[selectedResultIndex] : results[0];

  return (
    <div className="grid h-full grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Scenario list */}
      <div className="space-y-2 overflow-auto">
        <h3 className="text-sm font-semibold">Scenarios</h3>
        {results.map((result, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedResultIndex(idx)}
            className={`w-full rounded-md border p-2 text-left text-sm transition-colors ${
              (selectedResultIndex ?? 0) === idx
                ? "border-primary bg-primary/5"
                : "hover:bg-accent"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">{result.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  result.allowed
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {result.allowed ? "ALLOW" : "DENY"}
              </span>
            </div>
            <span className="text-xs text-muted-foreground">
              {result.duration_ms.toFixed(2)}ms
            </span>
          </button>
        ))}
      </div>

      {/* Trace detail */}
      <div className="col-span-2 space-y-4 overflow-auto">
        <h3 className="text-sm font-semibold">
          Trace: {selectedResult?.name ?? "Select a scenario"}
        </h3>

        {selectedResult && (
          <div className="space-y-3">
            {selectedResult.trace.map((step, idx) => {
              const colors = phaseColors[step.phase] ?? phaseColors.final;
              return (
                <div
                  key={idx}
                  className={`rounded-md border ${colors.border} ${colors.bg} p-3`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold uppercase ${colors.text}`}
                      >
                        {step.phase}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          step.allowed
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {step.allowed ? "ALLOW" : "DENY"}
                      </span>
                    </div>
                    {step.duration_us !== undefined && step.duration_us > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {(step.duration_us / 1000).toFixed(2)}ms
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm">{step.reason}</p>
                </div>
              );
            })}

            {/* Summary */}
            <div className="rounded-md border bg-background p-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium">Final Decision:</span>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-semibold ${
                    selectedResult.allowed
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {selectedResult.allowed ? "ALLOWED" : "DENIED"}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedResult.reason}
              </p>
              {selectedResult.matches_expected !== undefined && (
                <p
                  className={`mt-1 text-sm font-medium ${
                    selectedResult.matches_expected
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {selectedResult.matches_expected
                    ? "Matches expected outcome"
                    : "Does NOT match expected outcome"}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
