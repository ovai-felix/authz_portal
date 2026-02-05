"use client";

import { Handle, Position } from "reactflow";

interface ActionNodeProps {
  data: { label: string };
}

export function ActionNode({ data }: ActionNodeProps) {
  return (
    <div className="rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-2 shadow-sm">
      <Handle type="target" position={Position.Top} className="!bg-amber-400" />
      <div className="text-xs font-medium text-amber-600">ACTION</div>
      <div className="text-sm font-semibold">{data.label}</div>
      <Handle type="source" position={Position.Bottom} className="!bg-amber-400" />
    </div>
  );
}
