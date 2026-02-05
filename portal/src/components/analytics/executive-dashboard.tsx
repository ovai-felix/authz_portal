"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { ExecutiveDashboard } from "@/types/analytics";
import { Activity, CheckCircle, XCircle, Clock, ArrowUp } from "lucide-react";

interface ExecutiveDashboardCardsProps {
  data: ExecutiveDashboard;
}

export function ExecutiveDashboardCards({ data }: ExecutiveDashboardCardsProps) {
  const stats = [
    {
      label: "Total Requests",
      value: data.total_requests.toLocaleString(),
      icon: Activity,
      description: "authorization decisions",
    },
    {
      label: "Allow Rate",
      value: `${data.allow_rate}%`,
      icon: CheckCircle,
      description: `${data.allowed_requests.toLocaleString()} allowed`,
    },
    {
      label: "Denied",
      value: data.denied_requests.toLocaleString(),
      icon: XCircle,
      description: "denied requests",
    },
    {
      label: "P95 Latency",
      value: `${data.p95_latency}ms`,
      icon: Clock,
      description: `${data.availability}% availability`,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
