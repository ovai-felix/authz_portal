export type PortalRole =
  | "Portal:Owner"
  | "Portal:Admin"
  | "Portal:Approver"
  | "Portal:Auditor"
  | "Portal:Developer"
  | "Portal:Support"
  | "Portal:Viewer";

export const PORTAL_ROLES: PortalRole[] = [
  "Portal:Owner",
  "Portal:Admin",
  "Portal:Approver",
  "Portal:Auditor",
  "Portal:Developer",
  "Portal:Support",
  "Portal:Viewer",
];

const ROLE_INCLUDES: Record<PortalRole, PortalRole[]> = {
  "Portal:Owner": ["Portal:Admin", "Portal:Approver", "Portal:Auditor", "Portal:Developer", "Portal:Support", "Portal:Viewer"],
  "Portal:Admin": ["Portal:Approver", "Portal:Developer", "Portal:Viewer"],
  "Portal:Approver": [],
  "Portal:Auditor": ["Portal:Viewer"],
  "Portal:Developer": ["Portal:Viewer"],
  "Portal:Support": ["Portal:Viewer"],
  "Portal:Viewer": [],
};

export function expandRoles(assignedRoles: string[]): Set<string> {
  const effective = new Set<string>();
  for (const role of assignedRoles) {
    effective.add(role);
    const includes = ROLE_INCLUDES[role as PortalRole];
    if (includes) {
      for (const included of includes) {
        effective.add(included);
      }
    }
  }
  return effective;
}

export function hasPortalRole(portalRoles: string[], requiredRoles: PortalRole[]): boolean {
  const effective = expandRoles(portalRoles);
  return requiredRoles.some((role) => effective.has(role));
}
