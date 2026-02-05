"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { ComplianceScoreHistory } from "@/types/compliance";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface ComplianceScoreChartProps {
  history: ComplianceScoreHistory[];
}

const FRAMEWORK_COLORS: Record<string, string> = {
  NIST_800_53: "#3b82f6",
  HIPAA: "#ef4444",
  FEDRAMP: "#8b5cf6",
  SOC2: "#f59e0b",
  GDPR: "#10b981",
  PCI_DSS: "#ec4899",
};

export function ComplianceScoreChart({ history }: ComplianceScoreChartProps) {
  // Group by date and framework
  const groupedData = new Map<string, Record<string, number>>();

  for (const entry of history) {
    const date = new Date(entry.recorded_at).toLocaleDateString();
    if (!groupedData.has(date)) {
      groupedData.set(date, { date } as Record<string, number>);
    }
    const group = groupedData.get(date)!;
    group[entry.framework_code] = entry.score;
  }

  const chartData = Array.from(groupedData.values()).reverse();
  const frameworkCodes = [...new Set(history.map((h) => h.framework_code))];

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Compliance Score Trends</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64 text-muted-foreground">
          No score history available. Run a validation to start tracking.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Compliance Score Trends</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" fontSize={12} />
            <YAxis domain={[0, 100]} fontSize={12} />
            <Tooltip />
            <Legend />
            {frameworkCodes.map((code) => (
              <Line
                key={code}
                type="monotone"
                dataKey={code}
                stroke={FRAMEWORK_COLORS[code] || "#6b7280"}
                strokeWidth={2}
                dot={false}
                name={code.replace(/_/g, " ")}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
