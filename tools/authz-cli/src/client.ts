import type { AuthzConfig } from "./config";

export class ApiClient {
  private baseUrl: string;
  private headers: Record<string, string>;

  constructor(config: AuthzConfig) {
    this.baseUrl = config.api_url.replace(/\/$/, "");
    this.headers = {
      "Content-Type": "application/json",
      "x-authz-tenant-id": config.tenant_id,
    };
    if (config.token) {
      this.headers["Authorization"] = `Bearer ${config.token}`;
    }
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const res = await fetch(url, {
      method,
      headers: this.headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`API error ${res.status}: ${text || res.statusText}`);
    }

    return res.json();
  }

  get<T>(path: string): Promise<T> {
    return this.request("GET", path);
  }

  post<T>(path: string, body: unknown): Promise<T> {
    return this.request("POST", path, body);
  }

  put<T>(path: string, body: unknown): Promise<T> {
    return this.request("PUT", path, body);
  }

  delete<T>(path: string): Promise<T> {
    return this.request("DELETE", path);
  }
}
