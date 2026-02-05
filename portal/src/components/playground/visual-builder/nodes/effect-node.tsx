"use client";

import { Handle, Position } from "reactflow";

interface EffectNodeProps {
  data: { label: string; effect: string };
}

export function EffectNode({ data }: EffectNodeProps) {
  const isAllow = data.effect === "allow";

  return (
    <div
      className={`rounded-lg border-2 px-4 py-2 shadow-sm ${
        isAllow
          ? "border-green-500 bg-green-100"
          : "border-red-500 bg-red-100"
      }`}
    >
      <Handle type="target" position={Position.Top} />
      <div
        className={`text-xs font-bold uppercase ${
          isAllow ? "text-green-700" : "text-red-700"
        }`}
      >
        {data.effect}
      </div>
      <div className="text-sm font-semibold">{data.label}</div>
    </div>
  );
}
