"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PORTAL_ROLES = void 0;
exports.expandRoles = expandRoles;
exports.hasPortalRole = hasPortalRole;
exports.requirePortalRole = requirePortalRole;
/**
 * All portal roles ordered by privilege level (descending).
 */
exports.PORTAL_ROLES = [
    "Portal:Owner",
    "Portal:Admin",
    "Portal:Approver",
    "Portal:Auditor",
    "Portal:Developer",
    "Portal:Support",
    "Portal:Viewer",
];
/**
 * Role hierarchy: higher-privilege roles implicitly include lower-privilege
 * capabilities. Owner > Admin > the rest (flat).
 */
const ROLE_INCLUDES = {
    "Portal:Owner": [
        "Portal:Admin",
        "Portal:Approver",
        "Portal:Auditor",
        "Portal:Developer",
        "Portal:Support",
        "Portal:Viewer",
    ],
    "Portal:Admin": [
        "Portal:Approver",
        "Portal:Developer",
        "Portal:Viewer",
    ],
    "Portal:Approver": [],
    "Portal:Auditor": ["Portal:Viewer"],
    "Portal:Developer": ["Portal:Viewer"],
    "Portal:Support": ["Portal:Viewer"],
    "Portal:Viewer": [],
};
/**
 * Returns the effective set of roles for a user, expanding role hierarchy.
 */
function expandRoles(assignedRoles) {
    const effective = new Set();
    for (const role of assignedRoles) {
        effective.add(role);
        const includes = ROLE_INCLUDES[role];
        if (includes) {
            for (const included of includes) {
                effective.add(included);
            }
        }
    }
    return effective;
}
/**
 * Checks if a user has any of the required portal roles, considering the
 * role hierarchy.
 */
function hasPortalRole(user, requiredRoles) {
    const effective = expandRoles(user.portalRoles);
    return requiredRoles.some((role) => effective.has(role));
}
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
function requirePortalRole(...requiredRoles) {
    return async (request, reply) => {
        const user = request.user;
        if (!user) {
            return reply
                .status(401)
                .header("content-type", "application/problem+json")
                .send({
                type: "https://httpstatuses.com/401",
                title: "Unauthorized",
                status: 401,
                detail: "Authentication required",
            });
        }
        if (!hasPortalRole(user, requiredRoles)) {
            return reply
                .status(403)
                .header("content-type", "application/problem+json")
                .send({
                type: "https://httpstatuses.com/403",
                title: "Forbidden",
                status: 403,
                detail: `Requires one of: ${requiredRoles.join(", ")}`,
            });
        }
    };
}
