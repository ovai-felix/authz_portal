import fp from "fastify-plugin";
import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { createVerify, createPublicKey, createSecretKey, KeyObject } from "crypto";
import { badRequest } from "./errors";

/**
 * Decoded JWT claims expected from ID.me IdP / Auth0.
 */
export interface JwtClaims {
  sub: string;
  email?: string;
  tenant_id?: string;
  portal_roles?: string[];
  iss?: string;
  aud?: string | string[];
  exp?: number;
  iat?: number;
  [key: string]: unknown;
}

/**
 * Authenticated user attached to the request after JWT verification.
 */
export interface AuthUser {
  /** Subject identifier (user ID from IdP) */
  userId: string;
  /** User email */
  email: string;
  /** Tenant ID for multi-tenant isolation */
  tenantId: string;
  /** Portal roles assigned to the user */
  portalRoles: string[];
  /** Raw decoded JWT claims */
  claims: JwtClaims;
}

export interface JwtAuthOptions {
  /**
   * Mode of operation:
   * - "verify": Verify JWT using secret or JWKS (production)
   * - "gateway": Trust Kong-forwarded headers (behind API gateway)
   * - "stub": Accept any well-formed JWT without verification (local dev only)
   */
  mode: "verify" | "gateway" | "stub";

  /**
   * Shared secret for HS256 JWT verification in "verify" mode.
   * Mutually exclusive with jwksUri.
   */
  secret?: string;

  /**
   * JWKS endpoint URL for RS256 JWT verification in "verify" mode.
   * E.g. "https://idp.id.me/.well-known/jwks.json"
   */
  jwksUri?: string;

  /**
   * Expected issuer(s) for token validation.
   */
  issuer?: string | string[];

  /**
   * Expected audience(s) for token validation.
   */
  audience?: string | string[];

  /**
   * Paths that skip JWT authentication (e.g. ["/health", "/_next"]).
   * Matched as prefix.
   */
  skipPaths?: string[];
}

// Gateway mode header constants
const HEADER_USER_ID = "x-authz-user-id";
const HEADER_USER_EMAIL = "x-authz-user-email";
const HEADER_TENANT_ID = "x-authz-tenant-id";
const HEADER_PORTAL_ROLES = "x-authz-portal-roles";

/**
 * Decodes a base64url string to a UTF-8 string.
 */
function base64urlDecode(input: string): string {
  const padded = input + "=".repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded, "base64url").toString("utf-8");
}

/**
 * Decodes a JWT token without verifying the signature.
 * Returns [header, payload, signature] parts.
 */
function decodeJwt(token: string): { header: Record<string, unknown>; payload: JwtClaims; signature: string } {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid JWT format: expected 3 parts");
  }

  const header = JSON.parse(base64urlDecode(parts[0]));
  const payload = JSON.parse(base64urlDecode(parts[1])) as JwtClaims;
  return { header, payload, signature: parts[2] };
}

/**
 * Verifies a JWT signature using HMAC-SHA256 with a shared secret.
 */
function verifyHS256(token: string, secret: string): JwtClaims {
  const { createHmac } = require("crypto") as typeof import("crypto");
  const parts = token.split(".");
  const signatureInput = `${parts[0]}.${parts[1]}`;
  const expectedSignature = createHmac("sha256", secret)
    .update(signatureInput)
    .digest("base64url");

  if (expectedSignature !== parts[2]) {
    throw new Error("Invalid JWT signature");
  }

  const { payload } = decodeJwt(token);
  return payload;
}

/**
 * Validates standard JWT claims (exp, iss, aud).
 */
function validateClaims(claims: JwtClaims, options: JwtAuthOptions): void {
  const now = Math.floor(Date.now() / 1000);

  if (claims.exp !== undefined && claims.exp < now) {
    throw new Error("JWT has expired");
  }

  if (options.issuer) {
    const issuers = Array.isArray(options.issuer) ? options.issuer : [options.issuer];
    if (!claims.iss || !issuers.includes(claims.iss)) {
      throw new Error(`Invalid issuer: ${claims.iss}`);
    }
  }

  if (options.audience) {
    const audiences = Array.isArray(options.audience) ? options.audience : [options.audience];
    const tokenAud = Array.isArray(claims.aud) ? claims.aud : claims.aud ? [claims.aud] : [];
    if (!tokenAud.some((a) => audiences.includes(a))) {
      throw new Error(`Invalid audience: ${claims.aud}`);
    }
  }
}

/**
 * Extracts the Bearer token from the Authorization header.
 */
function extractBearerToken(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (!authHeader || typeof authHeader !== "string") return null;
  if (!authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim();
}

/**
 * Builds an AuthUser from decoded JWT claims.
 */
function claimsToUser(claims: JwtClaims): AuthUser {
  return {
    userId: claims.sub,
    email: claims.email ?? "",
    tenantId: claims.tenant_id ?? "",
    portalRoles: claims.portal_roles ?? [],
    claims,
  };
}

/**
 * Builds an AuthUser from gateway-forwarded headers (Kong OIDC mode).
 */
function headersToUser(request: FastifyRequest): AuthUser | null {
  const userId = request.headers[HEADER_USER_ID];
  if (!userId || typeof userId !== "string") return null;

  const email = (request.headers[HEADER_USER_EMAIL] as string) ?? "";
  const tenantId = (request.headers[HEADER_TENANT_ID] as string) ?? "";
  const rolesHeader = request.headers[HEADER_PORTAL_ROLES];
  const portalRoles = rolesHeader && typeof rolesHeader === "string"
    ? rolesHeader.split(",").map((r) => r.trim()).filter(Boolean)
    : [];

  return {
    userId,
    email,
    tenantId,
    portalRoles,
    claims: { sub: userId, email, tenant_id: tenantId, portal_roles: portalRoles },
  };
}

/**
 * Fastify plugin providing JWT authentication.
 *
 * Decorates `request.user` with an `AuthUser` object on successful auth.
 * Returns 401 for missing/invalid tokens.
 *
 * Three modes:
 * - **verify**: Validates JWT signature and claims using HS256 secret.
 * - **gateway**: Trusts headers from Kong/API gateway (x-authz-user-id, etc.).
 * - **stub**: Accepts any well-formed JWT without signature verification (dev only).
 */
export const jwtAuthPlugin = fp(
  async function jwtAuth(app: FastifyInstance, options: JwtAuthOptions) {
    const skipPaths = options.skipPaths ?? ["/health"];

    app.decorateRequest("user", null);

    app.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
      const urlPath = request.url.split("?")[0];
      if (skipPaths.some((p) => urlPath.startsWith(p))) {
        return;
      }

      // Gateway mode: trust forwarded headers
      if (options.mode === "gateway") {
        const user = headersToUser(request);
        if (!user) {
          const problem = badRequest("Missing required authentication headers");
          return reply
            .status(401)
            .header("content-type", "application/problem+json")
            .send({
              type: "https://httpstatuses.com/401",
              title: "Unauthorized",
              status: 401,
              detail: "Missing required authentication headers",
            });
        }
        request.user = user;
        return;
      }

      // Bearer token modes (verify and stub)
      const token = extractBearerToken(request);
      if (!token) {
        return reply
          .status(401)
          .header("content-type", "application/problem+json")
          .send({
            type: "https://httpstatuses.com/401",
            title: "Unauthorized",
            status: 401,
            detail: "Missing or invalid Authorization header",
          });
      }

      try {
        let claims: JwtClaims;

        if (options.mode === "stub") {
          // Stub mode: decode without verification (local dev only)
          const decoded = decodeJwt(token);
          claims = decoded.payload;
        } else if (options.mode === "verify") {
          if (!options.secret) {
            throw new Error("JWT secret is required in verify mode");
          }
          claims = verifyHS256(token, options.secret);
        } else {
          throw new Error(`Unknown JWT auth mode: ${options.mode}`);
        }

        validateClaims(claims, options);
        request.user = claimsToUser(claims);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Token verification failed";
        return reply
          .status(401)
          .header("content-type", "application/problem+json")
          .send({
            type: "https://httpstatuses.com/401",
            title: "Unauthorized",
            status: 401,
            detail: message,
          });
      }
    });
  },
  { name: "jwt-auth", fastify: "4.x", dependencies: ["error-handler"] }
);
