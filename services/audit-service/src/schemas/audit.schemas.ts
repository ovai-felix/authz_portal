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
