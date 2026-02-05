import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

const isStubAuth = process.env.STUB_AUTH === "true";

const stubProvider = CredentialsProvider({
  name: "Development Login",
  credentials: {
    email: { label: "Email", type: "email", placeholder: "dev@idme.local" },
    password: { label: "Password", type: "password" },
  },
  async authorize(credentials) {
    if (!credentials?.email) return null;
    return {
      id: "11111111-1111-1111-1111-111111111111",
      email: credentials.email,
      name: credentials.email.split("@")[0],
      tenantId: process.env.STUB_TENANT_ID || "99999999-9999-9999-9999-999999999999",
      portalRoles: (process.env.STUB_PORTAL_ROLES || "Portal:Owner").split(",").map((r) => r.trim()),
    };
  },
});

export const authOptions: NextAuthOptions = {
  providers: isStubAuth ? [stubProvider] : [],
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.tenantId = (user as any).tenantId;
        token.portalRoles = (user as any).portalRoles;
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.userId as string;
        (session.user as any).tenantId = token.tenantId as string;
        (session.user as any).portalRoles = token.portalRoles as string[];
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
