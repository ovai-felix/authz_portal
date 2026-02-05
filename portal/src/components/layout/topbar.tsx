"use client";

import { useSession, signOut } from "next-auth/react";
import { LogOut, Menu } from "lucide-react";
import { ROLE_DISPLAY_NAMES } from "@/lib/constants";

export function Topbar() {
  const { data: session } = useSession();

  return (
    <header className="flex h-14 items-center gap-4 border-b bg-card px-6">
      <button className="rounded-md p-1.5 text-muted-foreground hover:bg-accent lg:hidden">
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1" />

      {session?.user && (
        <div className="flex items-center gap-4">
          <div className="hidden text-right text-sm md:block">
            <p className="font-medium">{session.user.email}</p>
            <p className="text-xs text-muted-foreground">
              {session.user.portalRoles
                .map((r) => ROLE_DISPLAY_NAMES[r] || r)
                .join(", ")}
            </p>
          </div>

          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
            {session.user.email?.charAt(0).toUpperCase()}
          </div>

          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      )}
    </header>
  );
}
