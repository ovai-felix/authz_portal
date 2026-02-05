import { FastifyRequest, FastifyReply } from "fastify";
import { AuthUser } from "./jwt-auth";
/**
 * Known portal roles from the 7-role RBAC model.
 */
export type PortalRole = "Portal:Owner" | "Portal:Admin" | "Portal:Approver" | "Portal:Auditor" | "Portal:Developer" | "Portal:Support" | "Portal:Viewer";
/**
 * All portal roles ordered by privilege level (descending).
 */
export declare const PORTAL_ROLES: PortalRole[];
/**
 * Returns the effective set of roles for a user, expanding role hierarchy.
 */
export declare function expandRoles(assignedRoles: string[]): Set<string>;
/**
 * Checks if a user has any of the required portal roles, considering the
 * role hierarchy.
 */
export declare function hasPortalRole(user: AuthUser, requiredRoles: PortalRole[]): boolean;
/**
 * Creates a Fastify preHandler hook that enforces portal role requirements.
 * Returns 401 if no user is present, or 403 if the user lacks the required
 * role(s).
 *
 * @param requiredRoles - One or more portal roles. User must have at least one.
 *
 * @example
 * ```ts
 * app.get("/admin/settings", {
 *   preHandler: requirePortalRole("Portal:Admin"),
 * }, handler);
 *
 * app.delete("/dangerous", {
 *   preHandler: requirePortalRole("Portal:Owner"),
 * }, handler);
 * ```
 */
export declare function requirePortalRole(...requiredRoles: PortalRole[]): (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
