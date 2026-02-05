"use client";

import { FileText, CheckCircle, Clock, Shield } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface StatsCardsProps {
  policyCount: number;
  roleCount: number;
  activeCount: number;
  draftCount: number;
}

export function StatsCards({
  policyCount,
  roleCount,
  activeCount,
  draftCount,
}: StatsCardsProps) {
  const stats = [
    {
      title: "Total Policies",
      value: policyCount,
      icon: FileText,
      iconClassName: "text-muted-foreground",
    },
    {
      title: "Active Policies",
      value: activeCount,
      icon: CheckCircle,
      iconClassName: "text-green-600",
    },
    {
      title: "Draft Policies",
      value: draftCount,
      icon: Clock,
      iconClassName: "text-amber-500",
    },
    {
      title: "Total Roles",
      value: roleCount,
      icon: Shield,
      iconClassName: "text-muted-foreground",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <Icon className={`h-5 w-5 ${stat.iconClassName}`} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
