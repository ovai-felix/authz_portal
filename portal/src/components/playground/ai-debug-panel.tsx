"use client";

import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { useAIDebug } from "@/lib/hooks/use-ai-debug";

export function AIDebugPanel() {
  const { policyYaml, results, selectedResultIndex, scenarios } =
    usePlaygroundStore();
  const debug = useAIDebug();

  const idx = selectedResultIndex ?? 0;
  const selectedResult = results[idx];
  const selectedScenario = scenarios[idx];

  if (!selectedResult || !selectedScenario) {
    return (
      <div className="rounded-md border p-4 text-center text-sm text-muted-foreground">
        Run a simulation first, then select a result to debug.
      </div>
    );
  }

  const handleDebug = () => {
    debug.mutate({
      policy_yaml: policyYaml,
      scenario: {
        name: selectedScenario.name,
        resource: selectedScenario.resource,
        action: selectedScenario.action,
        attributes: selectedScenario.attributes,
      },
      decision: {
        allowed: selectedResult.allowed,
        reason: selectedResult.reason,
        trace: selectedResult.trace,
      },
    });
  };

  return (
    <div className="space-y-4 rounded-md border p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">AI Decision Debugger</h3>
        <button
          onClick={handleDebug}
          disabled={debug.isPending}
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
        >
          {debug.isPending ? "Analyzing..." : "Explain this decision"}
        </button>
      </div>

      <div className="text-sm">
        <span className="font-medium">{selectedScenario.name}</span>
        <span className="text-muted-foreground">
          {" "}{selectedScenario.resource}:{selectedScenario.action} →{" "}
        </span>
        <span
          className={
            selectedResult.allowed ? "text-green-600" : "text-red-600"
          }
        >
          {selectedResult.allowed ? "ALLOWED" : "DENIED"}
        </span>
      </div>

      {debug.isError && (
        <p className="text-sm text-destructive">{debug.error.message}</p>
      )}

      {debug.data && (
        <div className="space-y-3">
          <div className="rounded-md bg-muted p-3">
            <h4 className="text-xs font-semibold uppercase text-muted-foreground">
              Explanation
            </h4>
            <p className="mt-1 text-sm">{debug.data.explanation}</p>
          </div>

          {debug.data.key_factors.length > 0 && (
            <div className="rounded-md bg-blue-50 p-3">
              <h4 className="text-xs font-semibold uppercase text-blue-600">
                Key Factors
              </h4>
              <ul className="mt-1 space-y-1">
                {debug.data.key_factors.map((factor, i) => (
                  <li key={i} className="text-sm">
                    <span className="mr-1 text-blue-400">-</span>
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {debug.data.suggestions.length > 0 && (
            <div className="rounded-md bg-amber-50 p-3">
              <h4 className="text-xs font-semibold uppercase text-amber-600">
                Suggestions
              </h4>
              <ul className="mt-1 space-y-1">
                {debug.data.suggestions.map((suggestion, i) => (
                  <li key={i} className="text-sm">
                    <span className="mr-1 text-amber-400">-</span>
                    {suggestion}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
