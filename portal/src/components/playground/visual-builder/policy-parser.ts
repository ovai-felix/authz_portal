import type { Node, Edge } from "reactflow";

interface ParsedPermission {
  resource: string;
  action: string;
}

interface ParsedCondition {
  attribute_source: string;
  attribute_key: string;
  operator: string;
  value: unknown;
}

interface ParsedABACPolicy {
  name: string;
  priority: number;
  effect: string;
  resource_pattern: string;
  action_pattern: string;
  conditions: ParsedCondition[];
}

interface ParsedPolicy {
  permissions: ParsedPermission[];
  abac_policies: ParsedABACPolicy[];
}

export function parsePolicyToGraph(yaml: string): { nodes: Node[]; edges: Edge[] } {
  const parsed = parseYaml(yaml);
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  let nodeId = 0;
  const nextId = () => `node-${nodeId++}`;

  // Collect unique subjects, resources, actions
  const subjects = new Set<string>(["Subject"]);
  const resources = new Set<string>();
  const actions = new Set<string>();

  for (const perm of parsed.permissions) {
    resources.add(perm.resource);
    actions.add(perm.action);
  }
  for (const policy of parsed.abac_policies) {
    resources.add(policy.resource_pattern);
    actions.add(policy.action_pattern);
  }

  // Layer 0: Subject nodes
  const subjectIds: string[] = [];
  let x = 0;
  for (const sub of subjects) {
    const id = nextId();
    subjectIds.push(id);
    nodes.push({
      id,
      type: "subjectNode",
      position: { x: x * 250, y: 0 },
      data: { label: sub },
    });
    x++;
  }

  // Layer 1: Action nodes
  const actionIds: Map<string, string> = new Map();
  x = 0;
  for (const act of actions) {
    const id = nextId();
    actionIds.set(act, id);
    nodes.push({
      id,
      type: "actionNode",
      position: { x: x * 200, y: 150 },
      data: { label: act },
    });
    // Connect from subjects
    for (const subId of subjectIds) {
      edges.push({
        id: `e-${subId}-${id}`,
        source: subId,
        target: id,
        animated: true,
      });
    }
    x++;
  }

  // Layer 2: Resource nodes
  const resourceIds: Map<string, string> = new Map();
  x = 0;
  for (const res of resources) {
    const id = nextId();
    resourceIds.set(res, id);
    nodes.push({
      id,
      type: "resourceNode",
      position: { x: x * 200, y: 300 },
      data: { label: res },
    });
    x++;
  }

  // Connect actions to resources based on permissions
  for (const perm of parsed.permissions) {
    const actionId = actionIds.get(perm.action);
    const resourceId = resourceIds.get(perm.resource);
    if (actionId && resourceId) {
      edges.push({
        id: `e-${actionId}-${resourceId}`,
        source: actionId,
        target: resourceId,
      });
    }
  }

  // Layer 3: ABAC condition groups
  let condY = 450;
  for (const policy of parsed.abac_policies) {
    if (policy.conditions.length === 0) {
      // Effect node directly
      const effectId = nextId();
      nodes.push({
        id: effectId,
        type: "effectNode",
        position: { x: 0, y: condY },
        data: { label: policy.name, effect: policy.effect },
      });

      const resourceId = resourceIds.get(policy.resource_pattern);
      if (resourceId) {
        edges.push({
          id: `e-${resourceId}-${effectId}`,
          source: resourceId,
          target: effectId,
        });
      }
      condY += 100;
      continue;
    }

    // Create condition nodes
    let condX = 0;
    const conditionNodeIds: string[] = [];
    for (const cond of policy.conditions) {
      const condId = nextId();
      conditionNodeIds.push(condId);
      nodes.push({
        id: condId,
        type: "conditionNode",
        position: { x: condX * 220, y: condY },
        data: {
          source: cond.attribute_source,
          key: cond.attribute_key,
          operator: cond.operator,
          value: cond.value,
        },
      });

      const resourceId = resourceIds.get(policy.resource_pattern);
      if (resourceId) {
        edges.push({
          id: `e-${resourceId}-${condId}`,
          source: resourceId,
          target: condId,
          type: "conditionEdge",
          data: { label: "AND" },
        });
      }
      condX++;
    }

    // Effect node
    const effectId = nextId();
    nodes.push({
      id: effectId,
      type: "effectNode",
      position: { x: (condX * 220) / 2, y: condY + 120 },
      data: { label: policy.name, effect: policy.effect },
    });

    for (const condId of conditionNodeIds) {
      edges.push({
        id: `e-${condId}-${effectId}`,
        source: condId,
        target: effectId,
        type: "conditionEdge",
        data: { label: "AND" },
      });
    }

    condY += 250;
  }

  return { nodes, edges };
}

function parseYaml(yaml: string): ParsedPolicy {
  const permissions: ParsedPermission[] = [];
  const abacPolicies: ParsedABACPolicy[] = [];

  try {
    const parsed = JSON.parse(yaml);
    if (parsed.permissions) {
      for (const p of parsed.permissions) {
        permissions.push({ resource: p.resource, action: p.action });
      }
    }
    if (parsed.abac_policies) {
      for (const ap of parsed.abac_policies) {
        abacPolicies.push({
          name: ap.name || "unnamed",
          priority: ap.priority || 0,
          effect: ap.effect || "allow",
          resource_pattern: ap.resource_pattern || "*",
          action_pattern: ap.action_pattern || "*",
          conditions: ap.conditions || [],
        });
      }
    }
    return { permissions, abac_policies: abacPolicies };
  } catch {
    // Parse YAML-like format
  }

  const lines = yaml.split("\n");
  let section = "";
  let currentPerm: Partial<ParsedPermission> = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "permissions:") { section = "permissions"; continue; }
    if (trimmed === "abac_policies:") { section = "abac"; continue; }

    if (section === "permissions") {
      const resMatch = trimmed.match(/^-\s*resource:\s*["']?(.+?)["']?\s*$/);
      if (resMatch) { currentPerm.resource = resMatch[1]; }
      const actMatch = trimmed.match(/^action:\s*["']?(.+?)["']?\s*$/);
      if (actMatch && currentPerm.resource) {
        permissions.push({ resource: currentPerm.resource, action: actMatch[1] });
        currentPerm = {};
      }
    }
  }

  return { permissions, abac_policies: abacPolicies };
}
