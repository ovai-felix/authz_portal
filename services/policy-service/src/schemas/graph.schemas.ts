import { z } from "zod";

export const NODE_TYPES = ["principal", "resource", "action", "condition", "group", "organization"] as const;
export const EDGE_TYPES = ["permits", "denies", "member_of", "contains", "delegates", "inherits", "requires"] as const;

export const CreateNodeSchema = z.object({
  node_type: z.enum(NODE_TYPES),
  name: z.string().min(1).max(255),
  urn: z.string().optional(),
  attributes: z.record(z.unknown()).optional(),
});
export type CreateNode = z.infer<typeof CreateNodeSchema>;

export const CreateEdgeSchema = z.object({
  source_node_id: z.string().uuid(),
  target_node_id: z.string().uuid(),
  edge_type: z.enum(EDGE_TYPES),
  policy_id: z.string().optional(),
  priority: z.number().int().default(0),
  conditions: z.record(z.unknown()).optional(),
  valid_from: z.string().datetime().optional(),
  valid_until: z.string().datetime().optional(),
});
export type CreateEdge = z.infer<typeof CreateEdgeSchema>;

export const GraphQuerySchema = z.object({
  start_node_id: z.string().uuid(),
  edge_types: z.array(z.enum(EDGE_TYPES)).optional(),
  max_depth: z.number().int().min(1).max(10).default(5),
  direction: z.enum(["outbound", "inbound", "both"]).default("outbound"),
});
export type GraphQuery = z.infer<typeof GraphQuerySchema>;

export const GraphCheckSchema = z.object({
  principal_id: z.string().uuid(),
  resource_id: z.string().uuid(),
  action: z.string().min(1),
});
export type GraphCheck = z.infer<typeof GraphCheckSchema>;

export const NodeIdParamSchema = z.object({
  nodeId: z.string().uuid(),
});

export const EdgeIdParamSchema = z.object({
  edgeId: z.string().uuid(),
});

export const ListNodesQuerySchema = z.object({
  node_type: z.enum(NODE_TYPES).optional(),
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
});
