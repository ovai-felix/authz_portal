"use client";

import { useEffect, useRef } from "react";

interface GraphNode {
  id: string;
  node_type: string;
  name: string;
  attributes?: Record<string, unknown>;
}

interface GraphEdge {
  id: string;
  source_node_id: string;
  target_node_id: string;
  edge_type: string;
  priority: number;
}

interface GraphViewerProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  onNodeClick?: (nodeId: string) => void;
}

const NODE_COLORS: Record<string, string> = {
  principal: "#3b82f6",
  resource: "#10b981",
  action: "#f59e0b",
  condition: "#8b5cf6",
  group: "#ec4899",
  organization: "#6366f1",
};

const EDGE_COLORS: Record<string, string> = {
  permits: "#22c55e",
  denies: "#ef4444",
  member_of: "#6b7280",
  contains: "#a3a3a3",
  delegates: "#f59e0b",
  inherits: "#8b5cf6",
  requires: "#ec4899",
};

export function GraphViewer({ nodes, edges, onNodeClick }: GraphViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const positionsRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement?.getBoundingClientRect();
    const w = rect?.width ?? 600;
    const h = rect?.height ?? 400;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.scale(dpr, dpr);

    if (nodes.length === 0) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#6b7280";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No graph nodes yet.", w / 2, h / 2 - 10);
      ctx.font = "12px sans-serif";
      ctx.fillText("Create nodes via the API or run the seed migration.", w / 2, h / 2 + 14);
      return;
    }

    // Force-directed layout — cluster by node_type
    const typeGroups = new Map<string, GraphNode[]>();
    nodes.forEach((n) => {
      const arr = typeGroups.get(n.node_type) || [];
      arr.push(n);
      typeGroups.set(n.node_type, arr);
    });

    const positions = new Map<string, { x: number; y: number }>();
    const centerX = w / 2;
    const centerY = h / 2;
    const groupKeys = Array.from(typeGroups.keys());
    const groupRadius = Math.min(centerX, centerY) * 0.55;

    groupKeys.forEach((type, gi) => {
      const groupAngle = (2 * Math.PI * gi) / groupKeys.length - Math.PI / 2;
      const gx = centerX + groupRadius * Math.cos(groupAngle);
      const gy = centerY + groupRadius * Math.sin(groupAngle);
      const members = typeGroups.get(type)!;
      const spread = Math.min(80, 30 + members.length * 15);

      members.forEach((node, ni) => {
        const memberAngle = (2 * Math.PI * ni) / members.length;
        positions.set(node.id, {
          x: gx + spread * Math.cos(memberAngle),
          y: gy + spread * Math.sin(memberAngle),
        });
      });
    });
    positionsRef.current = positions;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Draw edges
    for (const edge of edges) {
      const source = positions.get(edge.source_node_id);
      const target = positions.get(edge.target_node_id);
      if (!source || !target) continue;

      const color = EDGE_COLORS[edge.edge_type] ?? "#6b7280";
      ctx.strokeStyle = color;
      ctx.lineWidth = edge.edge_type === "denies" ? 2 : 1;

      // Dashed line for denies
      if (edge.edge_type === "denies") {
        ctx.setLineDash([6, 3]);
      } else {
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrow head
      const angle = Math.atan2(target.y - source.y, target.x - source.x);
      const arrowLen = 8;
      const ax = target.x - 14 * Math.cos(angle);
      const ay = target.y - 14 * Math.sin(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - arrowLen * Math.cos(angle - 0.4), ay - arrowLen * Math.sin(angle - 0.4));
      ctx.lineTo(ax - arrowLen * Math.cos(angle + 0.4), ay - arrowLen * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();

      // Edge label
      const midX = (source.x + target.x) / 2;
      const midY = (source.y + target.y) / 2;
      ctx.fillStyle = color;
      ctx.font = "9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(edge.edge_type, midX, midY - 6);
    }

    // Draw nodes
    for (const node of nodes) {
      const pos = positions.get(node.id);
      if (!pos) continue;

      const color = NODE_COLORS[node.node_type] ?? "#6b7280";

      // Outer ring
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 14, 0, 2 * Math.PI);
      ctx.stroke();

      // Filled circle
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 14, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Inner dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 5, 0, 2 * Math.PI);
      ctx.fill();

      // Node label
      ctx.fillStyle = "#d1d5db";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(node.name, pos.x, pos.y + 26);
    }

    // Legend
    const legendX = 12;
    let legendY = h - (groupKeys.length * 18) - 8;
    ctx.font = "10px sans-serif";
    ctx.textAlign = "left";
    for (const type of groupKeys) {
      const color = NODE_COLORS[type] ?? "#6b7280";
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(legendX + 5, legendY, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#9ca3af";
      ctx.fillText(type, legendX + 14, legendY + 3);
      legendY += 18;
    }
  }, [nodes, edges]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onNodeClick) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const [nodeId, pos] of positionsRef.current) {
      const dist = Math.sqrt((x - pos.x) ** 2 + (y - pos.y) ** 2);
      if (dist < 16) {
        onNodeClick(nodeId);
        return;
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full rounded-md bg-slate-950"
      onClick={handleClick}
      style={{ cursor: nodes.length > 0 ? "pointer" : "default" }}
    />
  );
}
