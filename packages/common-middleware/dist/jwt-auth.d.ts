import { FastifyInstance } from "fastify";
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
export declare const jwtAuthPlugin: (app: FastifyInstance, options: JwtAuthOptions) => Promise<void>;
