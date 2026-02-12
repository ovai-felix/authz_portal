export interface TestCase {
  name: string;
  subject_id: string;
  resource: string;
  action: string;
  expected: "allow" | "deny";
  context?: Record<string, string>;
}

export interface TestResult {
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  duration_ms: number;
  error?: string;
}

export interface TestSuiteResult {
  total: number;
  passed: number;
  failed: number;
  results: TestResult[];
  duration_ms: number;
}

/**
 * TestRunner executes test cases against a policy by sending requests
 * to the authorization engine and comparing outcomes.
 */
export class TestRunner {
  constructor(private engineUrl: string) {}

  async runSuite(
    tenantId: string,
    definitionYaml: string,
    testCases: TestCase[]
  ): Promise<TestSuiteResult> {
    const suiteStart = performance.now();
    const results: TestResult[] = [];

    for (const tc of testCases) {
      const start = performance.now();
      try {
        const res = await fetch(`${this.engineUrl}/v1/simulate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            policy_yaml: definitionYaml,
            scenarios: [
              {
                name: tc.name,
                subject_id: tc.subject_id,
                resource: tc.resource,
                action: tc.action,
                context: tc.context ?? {},
              },
            ],
          }),
          signal: AbortSignal.timeout(10000),
        });

        const durationMs = performance.now() - start;

        if (!res.ok) {
          results.push({
            name: tc.name,
            passed: false,
            expected: tc.expected,
            actual: "error",
            duration_ms: durationMs,
            error: `Engine returned ${res.status}`,
          });
          continue;
        }

        const body = await res.json();
        const simResult = body.results?.[0];
        const actual = simResult?.allowed ? "allow" : "deny";
        const passed = actual === tc.expected;

        results.push({
          name: tc.name,
          passed,
          expected: tc.expected,
          actual,
          duration_ms: durationMs,
        });
      } catch (err) {
        results.push({
          name: tc.name,
          passed: false,
          expected: tc.expected,
          actual: "error",
          duration_ms: performance.now() - start,
          error: String(err),
        });
      }
    }

    const totalDuration = performance.now() - suiteStart;
    const passed = results.filter((r) => r.passed).length;

    return {
      total: results.length,
      passed,
      failed: results.length - passed,
      results,
      duration_ms: totalDuration,
    };
  }
}
