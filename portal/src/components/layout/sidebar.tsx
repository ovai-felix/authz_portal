"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  FileText,
  Shield,
  ScrollText,
  Users,
  Settings,
  ChevronLeft,
  Sparkles,
  FlaskConical,
  ClipboardCheck,
  BarChart3,
  Network,
  BookOpen,
  LayoutTemplate,
  Activity,
  FileBarChart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { hasPortalRole, PortalRole } from "@/lib/auth/roles";
import { useState } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: PortalRole[];
}

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Policies", href: "/policies", icon: FileText },
  { label: "AI Assistant", href: "/ai", icon: Sparkles, roles: ["Portal:Developer"] },
  { label: "Playground", href: "/playground", icon: FlaskConical, roles: ["Portal:Developer"] },
  { label: "Policy Graph", href: "/graph", icon: Network, roles: ["Portal:Developer"] },
  { label: "Catalog", href: "/catalog", icon: BookOpen },
  { label: "Templates", href: "/templates", icon: LayoutTemplate },
  { label: "Compliance", href: "/compliance", icon: ClipboardCheck },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Observability", href: "/observability", icon: Activity },
  { label: "Reports", href: "/reports", icon: FileBarChart, roles: ["Portal:Auditor"] },
  { label: "Roles", href: "/roles", icon: Shield, roles: ["Portal:Admin"] },
  { label: "Audit Log", href: "/audit", icon: ScrollText, roles: ["Portal:Auditor"] },
  { label: "Users", href: "/users", icon: Users, roles: ["Portal:Admin"] },
  { label: "Settings", href: "/settings", icon: Settings, roles: ["Portal:Admin"] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const userRoles = session?.user?.portalRoles ?? [];

  const visibleItems = navItems.filter(
    (item) => !item.roles || hasPortalRole(userRoles, item.roles)
  );

  return (
    <aside
      className={cn(
        "hidden border-r bg-card transition-all duration-300 lg:flex lg:flex-col",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-14 items-center border-b px-4">
        {!collapsed && (
          <span className="text-lg font-semibold">AuthZ Portal</span>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "ml-auto rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            collapsed && "mx-auto"
          )}
        >
          <ChevronLeft
            className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")}
          />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-2">
        {visibleItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                collapsed && "justify-center px-2"
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
