"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Play, Plus, Trash2 } from "lucide-react";
import { TestResultsPanel } from "./test-results-panel";

interface TestCase {
  name: string;
  subject_id: string;
  resource: string;
  action: string;
  expected: "allow" | "deny";
  context: Record<string, string>;
}

interface TestResult {
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  duration_ms: number;
  error?: string;
}

interface TestSuiteResult {
  total: number;
  passed: number;
  failed: number;
  results: TestResult[];
  duration_ms: number;
}

const emptyCase: TestCase = {
  name: "",
  subject_id: "",
  resource: "",
  action: "",
  expected: "allow",
  context: {},
};

export function TestSuitePanel() {
  const { policyYaml, scenarios } = usePlaygroundStore();
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [suiteResult, setSuiteResult] = useState<TestSuiteResult | null>(null);

  const runSuite = useMutation({
    mutationFn: async (cases: TestCase[]) => {
      const res = await fetch("/api/authz/v2/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          definition_yaml: policyYaml,
          test_cases: cases,
        }),
      });
      if (!res.ok) throw new Error("Failed to run test suite");
      return res.json() as Promise<TestSuiteResult>;
    },
    onSuccess: (data) => setSuiteResult(data),
  });

  const importFromScenarios = () => {
    const imported: TestCase[] = scenarios.map((s) => ({
      name: s.name,
      subject_id: s.attributes?.["subject.id"] ?? "user-1",
      resource: s.resource,
      action: s.action,
      expected: s.expected_allowed ? "allow" : "deny",
      context: s.attributes ?? {},
    }));
    setTestCases((prev) => [...prev, ...imported]);
  };

  const addCase = () => setTestCases((prev) => [...prev, { ...emptyCase }]);

  const removeCase = (idx: number) =>
    setTestCases((prev) => prev.filter((_, i) => i !== idx));

  const updateCase = (idx: number, field: keyof TestCase, value: string) => {
    setTestCases((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Test Suite</h2>
          <p className="text-sm text-muted-foreground">
            Define and run test cases against your current policy.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {scenarios.length > 0 && (
            <Button variant="outline" size="sm" onClick={importFromScenarios}>
              Import from Scenarios ({scenarios.length})
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={addCase}>
            <Plus className="mr-1 h-3 w-3" /> Add Test
          </Button>
          <Button
            size="sm"
            disabled={testCases.length === 0 || runSuite.isPending}
            onClick={() => runSuite.mutate(testCases)}
          >
            <Play className="mr-1 h-3 w-3" />
            {runSuite.isPending ? "Running..." : "Run Suite"}
          </Button>
        </div>
      </div>

      {testCases.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          <p className="mb-2">No test cases defined yet.</p>
          <p className="text-sm">
            Add test cases manually or import from your playground scenarios.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {testCases.map((tc, idx) => (
            <div key={idx} className="flex items-center gap-2 rounded border p-2">
              <Input
                placeholder="Test name"
                value={tc.name}
                onChange={(e) => updateCase(idx, "name", e.target.value)}
                className="flex-1 text-xs h-8"
              />
              <Input
                placeholder="Resource"
                value={tc.resource}
                onChange={(e) => updateCase(idx, "resource", e.target.value)}
                className="w-28 text-xs h-8"
              />
              <Input
                placeholder="Action"
                value={tc.action}
                onChange={(e) => updateCase(idx, "action", e.target.value)}
                className="w-24 text-xs h-8"
              />
              <select
                value={tc.expected}
                onChange={(e) => updateCase(idx, "expected", e.target.value)}
                className="h-8 rounded border bg-background px-2 text-xs"
              >
                <option value="allow">Allow</option>
                <option value="deny">Deny</option>
              </select>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => removeCase(idx)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {suiteResult && <TestResultsPanel result={suiteResult} />}
    </div>
  );
}
