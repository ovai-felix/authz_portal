"use client";

import { Handle, Position } from "reactflow";

interface SubjectNodeProps {
  data: { label: string };
}

export function SubjectNode({ data }: SubjectNodeProps) {
  return (
    <div className="rounded-lg border-2 border-blue-400 bg-blue-50 px-4 py-2 shadow-sm">
      <div className="text-xs font-medium text-blue-600">SUBJECT</div>
      <div className="text-sm font-semibold">{data.label}</div>
      <Handle type="source" position={Position.Bottom} className="!bg-blue-400" />
    </div>
  );
}
