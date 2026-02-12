import type {
  AuthzClientOptions,
  CheckRequest,
  CheckResponse,
  BatchCheckRequest,
  BatchCheckResponse,
} from "./types";

export class AuthzClient {
  private baseUrl: string;
  private headers: Record<string, string>;
  private timeoutMs: number;

  constructor(private opts: AuthzClientOptions) {
    this.baseUrl = opts.apiUrl.replace(/\/$/, "");
    this.timeoutMs = opts.timeoutMs ?? 5000;
    this.headers = {
      "Content-Type": "application/json",
      "x-authz-tenant-id": opts.tenantId,
    };
    if (opts.token) {
      this.headers["Authorization"] = `Bearer ${opts.token}`;
    }
  }

  /**
   * Check whether a subject is authorized to perform an action on a resource.
   *
   * ```ts
   * const { allowed } = await client.check({
   *   subjectId: "user-123",
   *   resource: "documents",
   *   action: "read",
   * });
   * ```
   */
  async check(req: CheckRequest): Promise<CheckResponse> {
    const body = {
      subject_id: req.subjectId,
      resource: req.resource,
      action: req.action,
      context: req.context ?? {},
    };

    const res = await fetch(`${this.baseUrl}/authz/v2/check`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(`AuthzClient: check failed with status ${res.status}`);
    }

    const data = await res.json();
    return {
      allowed: data.allowed ?? false,
      matchedPolicies: data.matched_policies ?? [],
      evaluationMs: data.evaluation_ms ?? 0,
    };
  }

  /**
   * Batch check multiple authorization requests in a single call.
   */
  async batchCheck(req: BatchCheckRequest): Promise<BatchCheckResponse> {
    const body = {
      checks: req.checks.map((c) => ({
        subject_id: c.subjectId,
        resource: c.resource,
        action: c.action,
        context: c.context ?? {},
      })),
    };

    const res = await fetch(`${this.baseUrl}/authz/v2/batch-check`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(`AuthzClient: batchCheck failed with status ${res.status}`);
    }

    const data = await res.json();
    return {
      results: (data.results ?? []).map((r: any) => ({
        allowed: r.allowed ?? false,
        matchedPolicies: r.matched_policies ?? [],
        evaluationMs: r.evaluation_ms ?? 0,
      })),
      evaluationMs: data.evaluation_ms ?? 0,
    };
  }

  /**
   * Sugar for `check()` that returns a boolean directly.
   *
   * ```ts
   * if (await client.can("user-123", "documents", "read")) {
   *   // authorized
   * }
   * ```
   */
  async can(
    subjectId: string,
    resource: string,
    action: string,
    context?: Record<string, string>
  ): Promise<boolean> {
    const { allowed } = await this.check({ subjectId, resource, action, context });
    return allowed;
  }
}
