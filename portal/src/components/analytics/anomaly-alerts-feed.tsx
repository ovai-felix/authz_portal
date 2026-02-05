"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AnomalyAlert } from "@/types/analytics";
import { AlertTriangle, Shield, Eye } from "lucide-react";
import Link from "next/link";

interface AnomalyAlertsFeedProps {
  alerts: AnomalyAlert[];
  onAcknowledge?: (alertId: string) => void;
}

const severityVariant: Record<string, "default" | "destructive" | "secondary" | "outline"> = {
  critical: "destructive",
  high: "destructive",
  medium: "secondary",
  low: "outline",
};

const statusColors: Record<string, string> = {
  open: "bg-red-100 text-red-800",
  acknowledged: "bg-yellow-100 text-yellow-800",
  investigating: "bg-blue-100 text-blue-800",
  resolved: "bg-green-100 text-green-800",
  false_positive: "bg-gray-100 text-gray-800",
};

export function AnomalyAlertsFeed({ alerts, onAcknowledge }: AnomalyAlertsFeedProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          Anomaly Alerts
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-muted-foreground">
            <Shield className="h-10 w-10 mb-2" />
            <p className="text-sm">No anomalies detected. All clear.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-start justify-between p-3 rounded-md border"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={severityVariant[alert.severity]}>
                      {alert.severity}
                    </Badge>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[alert.status]}`}>
                      {alert.status}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Risk: {alert.risk_score}/100
                    </span>
                  </div>
                  <p className="font-medium text-sm">{alert.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{alert.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(alert.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-1 ml-2 shrink-0">
                  {alert.status === "open" && onAcknowledge && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onAcknowledge(alert.id)}
                    >
                      Ack
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/analytics/anomalies?alert=${alert.id}`}>
                      <Eye className="h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
