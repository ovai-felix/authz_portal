import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth-options";

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:8000";

async function proxyRequest(req: NextRequest, { params }: { params: { path: string[] } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { type: "https://httpstatuses.com/401", title: "Unauthorized", status: 401, detail: "Not authenticated" },
      { status: 401 }
    );
  }

  const { path } = params;
  const backendPath = `/authz/v2/${path.join("/")}`;
  const url = new URL(backendPath, API_BASE_URL);
  url.search = req.nextUrl.search;

  const headers = new Headers();
  headers.set("x-authz-user-id", (session.user as any).id);
  headers.set("x-authz-user-email", session.user.email || "");
  headers.set("x-authz-tenant-id", (session.user as any).tenantId);
  headers.set("x-authz-portal-roles", ((session.user as any).portalRoles as string[]).join(","));

  const contentType = req.headers.get("content-type");
  if (contentType) {
    headers.set("content-type", contentType);
  }
  headers.set("accept", req.headers.get("accept") || "application/json");

  const fetchInit: RequestInit = {
    method: req.method,
    headers,
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    fetchInit.body = req.body;
    // @ts-expect-error -- Node fetch supports duplex streaming
    fetchInit.duplex = "half";
  }

  const upstream = await fetch(url.toString(), fetchInit);

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    responseHeaders.set(key, value);
  });

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
export const PATCH = proxyRequest;
