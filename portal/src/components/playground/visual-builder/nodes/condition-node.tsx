"use client";

import { Handle, Position } from "reactflow";

const sourceColors: Record<string, { border: string; bg: string; text: string }> = {
  subject: { border: "border-blue-300", bg: "bg-blue-50", text: "text-blue-600" },
  resource: { border: "border-green-300", bg: "bg-green-50", text: "text-green-600" },
  environment: { border: "border-orange-300", bg: "bg-orange-50", text: "text-orange-600" },
  context: { border: "border-purple-300", bg: "bg-purple-50", text: "text-purple-600" },
};

interface ConditionNodeProps {
  data: {
    source: string;
    key: string;
    operator: string;
    value: unknown;
  };
}

export function ConditionNode({ data }: ConditionNodeProps) {
  const colors = sourceColors[data.source] ?? sourceColors.context;

  return (
    <div
      className={`rounded-lg border-2 ${colors.border} ${colors.bg} px-3 py-2 shadow-sm`}
    >
      <Handle type="target" position={Position.Top} />
      <div className={`text-xs font-medium ${colors.text}`}>
        {data.source.toUpperCase()}
      </div>
      <div className="text-sm">
        <span className="font-mono">{data.key}</span>{" "}
        <span className="font-semibold">{data.operator}</span>{" "}
        <span className="font-mono text-xs">{JSON.stringify(data.value)}</span>
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
