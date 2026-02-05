"use client";

import { Handle, Position } from "reactflow";

interface ResourceNodeProps {
  data: { label: string };
}

export function ResourceNode({ data }: ResourceNodeProps) {
  return (
    <div className="rounded-lg border-2 border-green-400 bg-green-50 px-4 py-2 shadow-sm">
      <Handle type="target" position={Position.Top} className="!bg-green-400" />
      <div className="text-xs font-medium text-green-600">RESOURCE</div>
      <div className="text-sm font-semibold">{data.label}</div>
      <Handle type="source" position={Position.Bottom} className="!bg-green-400" />
    </div>
  );
}
