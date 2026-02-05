"use client";

import { useState } from "react";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { useSimulation } from "@/lib/hooks/use-playground";

export function EvaluationTester() {
  const { policyYaml, setResults, setActiveTab, setSelectedResultIndex } =
    usePlaygroundStore();
  const simulation = useSimulation();

  const [subject, setSubject] = useState("");
  const [resource, setResource] = useState("");
  const [action, setAction] = useState("");
  const [attributes, setAttributes] = useState("");

  const handleTest = async () => {
    const attrs: Record<string, string> = {};
    if (attributes.trim()) {
      for (const line of attributes.split("\n")) {
        const [key, val] = line.split("=").map((s) => s.trim());
        if (key && val) attrs[key] = val;
      }
    }
    if (subject) attrs["subject.id"] = subject;

    const scenarios = [
      {
        name: "Quick Test",
        resource,
        action,
        attributes: attrs,
      },
    ];

    const result = await simulation.mutateAsync({ policyYaml, scenarios });
    setResults(result.results);
    setSelectedResultIndex(0);
    setActiveTab("trace");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h2 className="text-lg font-semibold">Evaluation Tester</h2>
      <p className="text-sm text-muted-foreground">
        Test a single authorization decision against the current policy.
      </p>

      <div className="space-y-4 rounded-md border p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <label className="text-sm font-medium">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="user-123"
              className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Resource</label>
            <input
              type="text"
              value={resource}
              onChange={(e) => setResource(e.target.value)}
              placeholder="documents"
              className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Action</label>
            <input
              type="text"
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="read"
              className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">
            Attributes{" "}
            <span className="text-muted-foreground">(one per line: key=value)</span>
          </label>
          <textarea
            value={attributes}
            onChange={(e) => setAttributes(e.target.value)}
            placeholder={"subject.role=admin\ncontext.mfa_verified=true\nenvironment.network=internal"}
            rows={4}
            className="w-full resize-none rounded-md border px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <button
          onClick={handleTest}
          disabled={!resource || !action || simulation.isPending}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {simulation.isPending ? "Evaluating..." : "Run Test"}
        </button>

        {simulation.isError && (
          <p className="text-sm text-destructive">
            {simulation.error.message}
          </p>
        )}
      </div>

      {simulation.data && simulation.data.results[0] && (
        <div className="rounded-md border p-4">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
                simulation.data.results[0].allowed
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {simulation.data.results[0].allowed ? "ALLOWED" : "DENIED"}
            </span>
            <span className="text-sm text-muted-foreground">
              {simulation.data.results[0].reason}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Duration: {simulation.data.results[0].duration_ms.toFixed(2)}ms
          </p>
        </div>
      )}
    </div>
  );
}
