"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePolicies } from "@/lib/hooks/use-policies";
import { useRoles } from "@/lib/hooks/use-roles";
import { useAuditEvents } from "@/lib/hooks/use-audit";
import { useComplianceScores } from "@/lib/hooks/use-compliance";
import { useSecurityDashboard } from "@/lib/hooks/use-analytics";
import { ROUTES } from "@/lib/constants";

import { StatsCards } from "@/components/dashboard/stats-cards";
import { ActivityTimeline } from "@/components/dashboard/activity-timeline";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Shield,
  ScrollText,
  ArrowRight,
  ClipboardCheck,
  BarChart3,
  AlertTriangle,
} from "lucide-react";

export default function DashboardPage() {
  const {
    data: policiesData,
    isLoading: policiesLoading,
  } = usePolicies();

  const {
    data: rolesData,
    isLoading: rolesLoading,
  } = useRoles();

  const {
    data: auditData,
    isLoading: auditLoading,
  } = useAuditEvents();

  const { data: scoresData, isLoading: scoresLoading } = useComplianceScores();
  const { data: securityData, isLoading: securityLoading } = useSecurityDashboard("24h");

  const policies = useMemo(
    () => policiesData?.pages?.[0]?.data ?? [],
    [policiesData]
  );

  const roles = useMemo(
    () => rolesData?.pages?.[0]?.data ?? [],
    [rolesData]
  );

  const auditEvents = useMemo(
    () => auditData?.pages?.[0]?.data ?? [],
    [auditData]
  );

  const stats = useMemo(
    () => ({
      policyCount: policies.length,
      activeCount: policies.filter((p) => p.status === "active").length,
      draftCount: policies.filter((p) => p.status === "draft").length,
      roleCount: roles.length,
    }),
    [policies, roles]
  );

  const complianceScores = useMemo(
    () => scoresData?.data ?? [],
    [scoresData]
  );

  const avgComplianceScore = useMemo(() => {
    if (complianceScores.length === 0) return null;
    const sum = complianceScores.reduce((acc, s) => acc + s.latest_score, 0);
    return Math.round(sum / complianceScores.length);
  }, [complianceScores]);

  const openAlertCount = useMemo(() => {
    if (!securityData?.alert_summary) return 0;
    return securityData.alert_summary.open + securityData.alert_summary.acknowledged + securityData.alert_summary.investigating;
  }, [securityData]);

  const isLoading = policiesLoading || rolesLoading;

  const quickLinks = [
    {
      label: "Manage Policies",
      href: ROUTES.POLICIES,
      icon: FileText,
      description: "View and manage authorization policies",
    },
    {
      label: "Manage Roles",
      href: ROUTES.ROLES,
      icon: Shield,
      description: "View and manage roles",
    },
    {
      label: "Audit Log",
      href: ROUTES.AUDIT,
      icon: ScrollText,
      description: "Review the audit event trail",
    },
    {
      label: "Compliance",
      href: ROUTES.COMPLIANCE,
      icon: ClipboardCheck,
      description: "Compliance validation & scores",
    },
    {
      label: "Analytics",
      href: ROUTES.ANALYTICS,
      icon: BarChart3,
      description: "System metrics & monitoring",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Overview of your authorization system.
        </p>
      </div>

      {/* Stats Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-5 rounded" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-9 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <StatsCards
          policyCount={stats.policyCount}
          roleCount={stats.roleCount}
          activeCount={stats.activeCount}
          draftCount={stats.draftCount}
        />
      )}

      {/* Compliance & Security Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link href={ROUTES.COMPLIANCE}>
          <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Compliance Score
              </CardTitle>
              <ClipboardCheck className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {scoresLoading ? (
                <Skeleton className="h-9 w-24" />
              ) : avgComplianceScore !== null ? (
                <div className="flex items-baseline gap-3">
                  <span
                    className={`text-3xl font-bold ${
                      avgComplianceScore >= 80
                        ? "text-green-600"
                        : avgComplianceScore >= 60
                        ? "text-amber-500"
                        : "text-destructive"
                    }`}
                  >
                    {avgComplianceScore}/100
                  </span>
                  <span className="text-sm text-muted-foreground">
                    avg across {complianceScores.length} framework
                    {complianceScores.length !== 1 ? "s" : ""}
                  </span>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">
                  No validations yet
                </span>
              )}
            </CardContent>
          </Card>
        </Link>

        <Link href={ROUTES.ANALYTICS_SECURITY}>
          <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Security Alerts
              </CardTitle>
              <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {securityLoading ? (
                <Skeleton className="h-9 w-24" />
              ) : openAlertCount > 0 ? (
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-amber-500">
                    {openAlertCount}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    active alert{openAlertCount !== 1 ? "s" : ""}
                  </span>
                  {securityData?.alert_summary?.open ? (
                    <Badge variant="destructive" className="text-xs">
                      {securityData.alert_summary.open} new
                    </Badge>
                  ) : null}
                </div>
              ) : (
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-green-600">0</span>
                  <span className="text-sm text-muted-foreground">
                    active alerts
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Activity + Quick Links */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest events from the audit log.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {auditLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex gap-4">
                    <Skeleton className="h-4 w-4 rounded-full shrink-0 mt-1" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ActivityTimeline events={auditEvents.slice(0, 10)} />
            )}
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
            <CardDescription>
              Navigate to key sections of the portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-3 h-auto py-3 mb-2"
                  >
                    <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium">{link.label}</span>
                      <span className="text-xs text-muted-foreground font-normal">
                        {link.description}
                      </span>
                    </div>
                    <ArrowRight className="h-4 w-4 ml-auto shrink-0 text-muted-foreground" />
                  </Button>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
