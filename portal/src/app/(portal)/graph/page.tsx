"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { GraphViewer } from "@/components/graph/graph-viewer";
import { NodeDetailPanel } from "@/components/graph/node-detail-panel";

const NODE_TYPES = ["principal", "resource", "action", "condition", "group", "organization"] as const;

async function fetchAllNodes() {
  const res = await fetch(`/api/authz/v2/graph/nodes?size=100`);
  if (!res.ok) throw new Error("Failed to fetch graph nodes");
  return res.json();
}

async function fetchGraphData(): Promise<{ nodes: any[]; edges: any[] }> {
  // Fetch all nodes first
  const nodesRes = await fetch(`/api/authz/v2/graph/nodes?size=100`);
  if (!nodesRes.ok) return { nodes: [], edges: [] };
  const nodesData = await nodesRes.json();
  const allNodes = nodesData.data ?? [];
  if (allNodes.length === 0) return { nodes: [], edges: [] };

  // Query subgraph from every node to collect all edges.
  // Use the first node as a starting point with high depth and 'both' direction
  // to traverse the entire connected graph.
  const res = await fetch(`/api/authz/v2/graph/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      start_node_id: allNodes[0].id,
      max_depth: 10,
      direction: "both",
    }),
  });
  if (!res.ok) return { nodes: allNodes, edges: [] };
  const subgraph = await res.json();

  // Merge: use all nodes (the subgraph might miss disconnected ones)
  const subgraphNodeIds = new Set((subgraph.nodes ?? []).map((n: any) => n.id));
  const mergedNodes = [...(subgraph.nodes ?? [])];
  for (const node of allNodes) {
    if (!subgraphNodeIds.has(node.id)) {
      mergedNodes.push(node);
    }
  }

  return { nodes: mergedNodes, edges: subgraph.edges ?? [] };
}

export default function GraphPage() {
  const [filterType, setFilterType] = useState<string>("");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const { data: graphData, isLoading: graphLoading } = useQuery({
    queryKey: ["graph-full"],
    queryFn: fetchGraphData,
  });

  const allNodes = graphData?.nodes ?? [];
  const allEdges = graphData?.edges ?? [];

  // Filter nodes for the sidebar list
  const filteredNodes = filterType
    ? allNodes.filter((n: any) => n.node_type === filterType)
    : allNodes;

  // For visualization: if filtering, show only matching nodes and their edges
  const visNodes = filterType
    ? allNodes.filter((n: any) => n.node_type === filterType)
    : allNodes;
  const visNodeIds = new Set(visNodes.map((n: any) => n.id));
  const visEdges = filterType
    ? allEdges.filter((e: any) => visNodeIds.has(e.source_node_id) || visNodeIds.has(e.target_node_id))
    : allEdges;

  // When filtering, also include connected nodes so edges render
  if (filterType) {
    for (const edge of visEdges) {
      if (!visNodeIds.has(edge.source_node_id)) {
        const node = allNodes.find((n: any) => n.id === edge.source_node_id);
        if (node) { visNodes.push(node); visNodeIds.add(node.id); }
      }
      if (!visNodeIds.has(edge.target_node_id)) {
        const node = allNodes.find((n: any) => n.id === edge.target_node_id);
        if (node) { visNodes.push(node); visNodeIds.add(node.id); }
      }
    }
  }

  const selectedNode = allNodes.find((n: any) => n.id === selectedNodeId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Policy Graph</h1>
          <p className="text-muted-foreground">
            Visualize and manage the authorization graph
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{allNodes.length} nodes</span>
          <span className="text-muted-foreground/50">|</span>
          <span>{allEdges.length} edges</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Select value={filterType || "all"} onValueChange={(v) => setFilterType(v === "all" ? "" : v)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All node types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {NODE_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t} ({allNodes.filter((n: any) => n.node_type === t).length})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>
              Graph Visualization
              {filterType && (
                <Badge variant="outline" className="ml-2 font-normal">
                  Showing: {filterType}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[500px]">
            {graphLoading ? (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                Loading graph data...
              </div>
            ) : (
              <GraphViewer
                nodes={visNodes}
                edges={visEdges}
                onNodeClick={setSelectedNodeId}
              />
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                {filterType ? `${filterType} nodes` : "All nodes"} ({filteredNodes.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {graphLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ) : filteredNodes.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No nodes found.
                </p>
              ) : (
                <div className="space-y-1 max-h-[400px] overflow-auto">
                  {filteredNodes.map((node: any) => (
                    <div
                      key={node.id}
                      className={`flex items-center justify-between p-2 rounded cursor-pointer hover:bg-muted ${
                        selectedNodeId === node.id ? "bg-muted" : ""
                      }`}
                      onClick={() => setSelectedNodeId(node.id)}
                    >
                      <span className="text-sm truncate">{node.name}</span>
                      <Badge variant="secondary" className="text-xs shrink-0 ml-2">{node.node_type}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {selectedNode && (
            <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNodeId(null)} />
          )}
        </div>
      </div>
    </div>
  );
}
