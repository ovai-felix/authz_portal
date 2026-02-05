import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      tenantId: string;
      portalRoles: string[];
    };
  }

  interface User {
    tenantId: string;
    portalRoles: string[];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: string;
    tenantId: string;
    portalRoles: string[];
  }
}
