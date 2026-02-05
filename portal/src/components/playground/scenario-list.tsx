"use client";

import { useState } from "react";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { useSimulation } from "@/lib/hooks/use-playground";
import type { PlaygroundScenario } from "@/types/playground";

export function ScenarioList() {
  const {
    policyYaml,
    scenarios,
    addScenario,
    removeScenario,
    setResults,
    setActiveTab,
    results,
  } = usePlaygroundStore();
  const simulation = useSimulation();
  const [showForm, setShowForm] = useState(false);

  const handleRunAll = async () => {
    if (scenarios.length === 0) return;
    const result = await simulation.mutateAsync({ policyYaml, scenarios });
    setResults(result.results);
    setActiveTab("trace");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          Scenarios ({scenarios.length})
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => setShowForm(true)}
            className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            + Add
          </button>
          <button
            onClick={handleRunAll}
            disabled={scenarios.length === 0 || simulation.isPending}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
          >
            {simulation.isPending ? "Running..." : "Run All"}
          </button>
        </div>
      </div>

      {showForm && (
        <ScenarioForm
          onAdd={(scenario) => {
            addScenario(scenario);
            setShowForm(false);
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div className="space-y-2">
        {scenarios.map((scenario, idx) => {
          const result = results[idx];
          return (
            <div
              key={idx}
              className="flex items-center justify-between rounded-md border p-3"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-medium">{scenario.name}</p>
                <p className="text-xs text-muted-foreground">
                  {scenario.resource}:{scenario.action}
                  {scenario.attributes &&
                    Object.keys(scenario.attributes).length > 0 &&
                    ` (${Object.keys(scenario.attributes).length} attrs)`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {result && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      result.allowed
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {result.allowed ? "ALLOW" : "DENY"}
                  </span>
                )}
                {result?.matches_expected !== undefined && (
                  <span
                    className={`text-xs ${
                      result.matches_expected
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {result.matches_expected ? "Pass" : "Fail"}
                  </span>
                )}
                <button
                  onClick={() => removeScenario(idx)}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          );
        })}

        {scenarios.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No scenarios. Add one or load a template.
          </p>
        )}
      </div>
    </div>
  );
}

function ScenarioForm({
  onAdd,
  onCancel,
}: {
  onAdd: (scenario: PlaygroundScenario) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [resource, setResource] = useState("");
  const [action, setAction] = useState("");
  const [attrs, setAttrs] = useState("");
  const [expectedAllowed, setExpectedAllowed] = useState<string>("none");

  const handleSubmit = () => {
    const attributes: Record<string, string> = {};
    if (attrs.trim()) {
      for (const line of attrs.split("\n")) {
        const [key, val] = line.split("=").map((s) => s.trim());
        if (key && val) attributes[key] = val;
      }
    }

    onAdd({
      name: name || `${resource}:${action}`,
      resource,
      action,
      attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
      expected_allowed:
        expectedAllowed === "none"
          ? undefined
          : expectedAllowed === "true",
    });
  };

  return (
    <div className="space-y-3 rounded-md border bg-muted/50 p-3">
      <div className="grid grid-cols-3 gap-2">
        <input
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded border px-2 py-1.5 text-sm"
        />
        <input
          placeholder="Resource"
          value={resource}
          onChange={(e) => setResource(e.target.value)}
          className="rounded border px-2 py-1.5 text-sm"
        />
        <input
          placeholder="Action"
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className="rounded border px-2 py-1.5 text-sm"
        />
      </div>
      <textarea
        placeholder="Attributes (key=value per line)"
        value={attrs}
        onChange={(e) => setAttrs(e.target.value)}
        rows={2}
        className="w-full rounded border px-2 py-1.5 font-mono text-sm"
      />
      <div className="flex items-center gap-4">
        <select
          value={expectedAllowed}
          onChange={(e) => setExpectedAllowed(e.target.value)}
          className="rounded border px-2 py-1.5 text-sm"
        >
          <option value="none">No expectation</option>
          <option value="true">Expect ALLOW</option>
          <option value="false">Expect DENY</option>
        </select>
        <div className="flex gap-2">
          <button
            onClick={handleSubmit}
            disabled={!resource || !action}
            className="rounded bg-primary px-3 py-1 text-xs text-primary-foreground disabled:opacity-50"
          >
            Add
          </button>
          <button
            onClick={onCancel}
            className="rounded border px-3 py-1 text-xs hover:bg-accent"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
