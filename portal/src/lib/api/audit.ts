import { apiGet } from "./client";
import type { AuditEvent } from "@/types/api";
import type { PaginatedResponse } from "@/types/pagination";

export interface AuditFilters {
  entity_type?: string;
  entity_id?: string;
  event_type?: string;
  from?: string;
  to?: string;
  cursor?: string;
  size?: number;
}

export async function listAuditEvents(filters?: AuditFilters): Promise<PaginatedResponse<AuditEvent>> {
  return apiGet<PaginatedResponse<AuditEvent>>("/authz/v2/audit/events", {
    entity_type: filters?.entity_type,
    entity_id: filters?.entity_id,
    event_type: filters?.event_type,
    from: filters?.from,
    to: filters?.to,
    cursor: filters?.cursor,
    size: filters?.size,
  });
}
