import { z } from "zod";

export const IngestEventSchema = z.object({
  tenant_id: z.string().uuid(),
  event_type: z.string().min(1),
  entity_type: z.string().min(1),
  entity_id: z.string().min(1),
  payload: z.record(z.unknown()).default({}),
  timestamp: z.string().optional(),
});

export type IngestEvent = z.infer<typeof IngestEventSchema>;

export const DashboardQuerySchema = z.object({
  period: z.enum(["24h", "7d", "30d"]).default("24h"),
});

export const AlertListQuerySchema = z.object({
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
  status: z.string().optional(),
  severity: z.string().optional(),
});

export const AlertIdParamSchema = z.object({
  alertId: z.string().min(1),
});

export const AcknowledgeAlertSchema = z.object({
  acknowledged_by: z.string().uuid(),
});

export const ResolveAlertSchema = z.object({
  resolved_by: z.string().uuid(),
  status: z.enum(["resolved", "false_positive"]).default("resolved"),
  resolution_notes: z.string().optional(),
});

export const MetricsQuerySchema = z.object({
  metric_name: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(5000).optional(),
});

export const DecisionsQuerySchema = z.object({
  period: z.enum(["1h", "24h", "7d", "30d"]).default("24h"),
});

export const PerformanceQuerySchema = z.object({
  period: z.enum(["1h", "24h", "7d", "30d"]).default("24h"),
});
