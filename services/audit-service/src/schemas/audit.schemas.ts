import { z } from "zod";

export const IngestAuditEventSchema = z.object({
  tenant_id: z.string().uuid(),
  entity_type: z.string().min(1),
  entity_id: z.string().min(1),
  event_type: z.string().min(1),
  payload: z.record(z.unknown())
});

export type IngestAuditEvent = z.infer<typeof IngestAuditEventSchema>;

export const QueryAuditEventsSchema = z.object({
  entity_type: z.string().optional(),
  entity_id: z.string().optional(),
  event_type: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional()
});

export type QueryAuditEvents = z.infer<typeof QueryAuditEventsSchema>;

// ---------------------------------------------------------------------------
// Decision Events
// ---------------------------------------------------------------------------

export const DecisionEventSchema = z.object({
  tenant_id: z.string().uuid(),
  decision_id: z.string().min(1),
  principal_hash: z.string().min(1),
  resource_urn: z.string().min(1),
  action: z.string().min(1),
  decision: z.enum(["allow", "deny", "abstain", "error"]),
  policy_urn: z.string().optional(),
  enforcement_domain: z.enum(["internal", "external", "cross"]).default("internal"),
  enforcement_point: z.string().optional(),
  evaluation_ms: z.number().min(0).default(0),
  context_attributes_hash: z.string().optional(),
  trace: z.array(z.record(z.unknown())).optional(),
  caller_type: z.string().optional(),
  sdk_version: z.string().optional(),
});

export type DecisionEvent = z.infer<typeof DecisionEventSchema>;

export const QueryDecisionEventsSchema = z.object({
  resource_urn: z.string().optional(),
  policy_urn: z.string().optional(),
  decision: z.enum(["allow", "deny", "abstain", "error"]).optional(),
  action: z.string().optional(),
  enforcement_domain: z.enum(["internal", "external", "cross"]).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
});

export type QueryDecisionEvents = z.infer<typeof QueryDecisionEventsSchema>;
