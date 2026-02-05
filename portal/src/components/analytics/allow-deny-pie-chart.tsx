"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { ExecutiveDashboard } from "@/types/analytics";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface AllowDenyPieChartProps {
  data: ExecutiveDashboard;
}

const COLORS = ["#22c55e", "#ef4444"];

export function AllowDenyPieChart({ data }: AllowDenyPieChartProps) {
  const chartData = [
    { name: "Allowed", value: data.allowed_requests },
    { name: "Denied", value: data.denied_requests },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Allow/Deny Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey="value"
            >
              {chartData.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
