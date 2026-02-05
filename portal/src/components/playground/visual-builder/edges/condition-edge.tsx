"use client";

import { BaseEdge, getBezierPath, type EdgeProps } from "reactflow";

export function ConditionEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge path={edgePath} markerEnd={markerEnd} style={{ stroke: "#9333ea" }} />
      {data?.label && (
        <foreignObject
          width={40}
          height={20}
          x={labelX - 20}
          y={labelY - 10}
          requiredExtensions="http://www.w3.org/1999/xhtml"
        >
          <div className="flex h-full items-center justify-center">
            <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-700">
              {data.label}
            </span>
          </div>
        </foreignObject>
      )}
    </>
  );
}
