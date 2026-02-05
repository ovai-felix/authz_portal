import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth-options";
import { ApiError, ProblemDetail } from "@/types/errors";

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:8000";

interface FetchOptions extends RequestInit {
  params?: Record<string, string | number | undefined>;
}

function buildUrl(path: string, params?: Record<string, string | number | undefined>): string {
  const url = new URL(path, API_BASE_URL);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return {};
  }
  return {
    "x-authz-user-id": session.user.id,
    "x-authz-user-email": session.user.email || "",
    "x-authz-tenant-id": session.user.tenantId,
    "x-authz-portal-roles": session.user.portalRoles.join(","),
  };
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/problem+json") || contentType.includes("application/json")) {
      const problem = await response.json() as ProblemDetail;
      throw new ApiError(problem);
    }
    throw new ApiError({
      type: `https://httpstatuses.com/${response.status}`,
      title: response.statusText,
      status: response.status,
      detail: await response.text(),
    });
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function apiGet<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const url = buildUrl(path, params);
  const response = await fetch(url, {
    method: "GET",
    headers: {
      ...authHeaders,
      "Accept": "application/json",
    },
    cache: "no-store",
  });
  return handleResponse<T>(response);
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const url = buildUrl(path);
  const response = await fetch(url, {
    method: "POST",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  return handleResponse<T>(response);
}

export async function apiPut<T>(path: string, body?: unknown): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const url = buildUrl(path);
  const response = await fetch(url, {
    method: "PUT",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  return handleResponse<T>(response);
}

export async function apiDelete<T>(path: string, body?: unknown): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const url = buildUrl(path);
  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  return handleResponse<T>(response);
}
