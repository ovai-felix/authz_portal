"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { ExecutiveDashboard } from "@/types/analytics";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface RequestVolumeChartProps {
  data: ExecutiveDashboard;
}

export function RequestVolumeChart({ data }: RequestVolumeChartProps) {
  // For now, show a summary chart with allowed vs denied
  const chartData = [
    { name: "Allowed", value: data.allowed_requests, fill: "#22c55e" },
    { name: "Denied", value: data.denied_requests, fill: "#ef4444" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request Volume</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#3b82f6"
              fill="#3b82f680"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
