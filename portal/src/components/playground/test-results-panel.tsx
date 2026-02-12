"use client";

import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Clock } from "lucide-react";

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

interface TestResultsPanelProps {
  result: TestSuiteResult;
}

export function TestResultsPanel({ result }: TestResultsPanelProps) {
  const passRate = result.total > 0 ? Math.round((result.passed / result.total) * 100) : 0;

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Test Results</h3>
        <div className="flex items-center gap-3 text-sm">
          <span className="flex items-center gap-1 text-green-600">
            <CheckCircle2 className="h-3.5 w-3.5" /> {result.passed} passed
          </span>
          <span className="flex items-center gap-1 text-red-600">
            <XCircle className="h-3.5 w-3.5" /> {result.failed} failed
          </span>
          <span className="flex items-center gap-1 text-muted-foreground">
            <Clock className="h-3.5 w-3.5" /> {result.duration_ms.toFixed(0)}ms
          </span>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-green-500 transition-all"
          style={{ width: `${passRate}%` }}
        />
      </div>

      <div className="space-y-1">
        {result.results.map((r, i) => (
          <div
            key={i}
            className={`flex items-center justify-between rounded p-2 text-xs ${
              r.passed ? "bg-green-50 dark:bg-green-950/20" : "bg-red-50 dark:bg-red-950/20"
            }`}
          >
            <div className="flex items-center gap-2">
              {r.passed ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-red-600" />
              )}
              <span className="font-medium">{r.name}</span>
            </div>
            <div className="flex items-center gap-2">
              {!r.passed && (
                <span className="text-muted-foreground">
                  expected {r.expected}, got {r.actual}
                </span>
              )}
              {r.error && (
                <Badge variant="destructive" className="text-[10px]">
                  {r.error}
                </Badge>
              )}
              <span className="text-muted-foreground">{r.duration_ms.toFixed(0)}ms</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
