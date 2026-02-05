"use client";

import { useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  type NodeTypes,
  type EdgeTypes,
} from "reactflow";
import "reactflow/dist/style.css";

import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { parsePolicyToGraph } from "./policy-parser";
import { SubjectNode } from "./nodes/subject-node";
import { ResourceNode } from "./nodes/resource-node";
import { ActionNode } from "./nodes/action-node";
import { ConditionNode } from "./nodes/condition-node";
import { EffectNode } from "./nodes/effect-node";
import { ConditionEdge } from "./edges/condition-edge";

const nodeTypes: NodeTypes = {
  subjectNode: SubjectNode,
  resourceNode: ResourceNode,
  actionNode: ActionNode,
  conditionNode: ConditionNode,
  effectNode: EffectNode,
};

const edgeTypes: EdgeTypes = {
  conditionEdge: ConditionEdge,
};

export function FlowCanvas() {
  const policyYaml = usePlaygroundStore((s) => s.policyYaml);

  const { nodes, edges } = useMemo(
    () => parsePolicyToGraph(policyYaml),
    [policyYaml]
  );

  if (nodes.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center rounded-md border bg-muted/50 text-muted-foreground">
        Add permissions or ABAC policies to see the visual graph.
      </div>
    );
  }

  return (
    <div className="h-[600px] rounded-md border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
      >
        <Background />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            switch (node.type) {
              case "subjectNode":
                return "#93c5fd";
              case "resourceNode":
                return "#86efac";
              case "actionNode":
                return "#fcd34d";
              case "conditionNode":
                return "#c4b5fd";
              case "effectNode":
                return node.data?.effect === "allow" ? "#86efac" : "#fca5a5";
              default:
                return "#e5e7eb";
            }
          }}
        />
      </ReactFlow>
    </div>
  );
}
