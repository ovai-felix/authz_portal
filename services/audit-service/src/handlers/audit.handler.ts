import { FastifyRequest, FastifyReply } from "fastify";
import { AuditRepository } from "../repositories/audit.repository";
import {
  IngestAuditEventSchema,
  QueryAuditEventsSchema
} from "../schemas/audit.schemas";
import { toPublicId, parsePaginationParams } from "@idme/common-middleware";

function serializeEvent(event: {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  hash: string;
  prev_hash: string | null;
  created_at: Date;
}) {
  return {
    id: toPublicId("aud", event.id),
    tenant_id: event.tenant_id,
    entity_type: event.entity_type,
    entity_id: event.entity_id,
    event_type: event.event_type,
    payload: event.payload,
    hash: event.hash,
    prev_hash: event.prev_hash,
    created_at: event.created_at
  };
}

async function forwardToAnalytics(analyticsUrl: string, event: {
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  event_type: string;
  payload: Record<string, unknown>;
}): Promise<void> {
  try {
    await fetch(`${analyticsUrl}/internal/analytics/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: event.tenant_id,
        event_type: event.event_type,
        entity_type: event.entity_type,
        entity_id: event.entity_id,
        payload: event.payload,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Fire-and-forget: don't block audit ingestion
  }
}

export function createAuditHandlers(repo: AuditRepository, analyticsServiceUrl?: string) {
  return {
    async listEvents(request: FastifyRequest, reply: FastifyReply) {
      const query = QueryAuditEventsSchema.parse(request.query);
      const tenantId = request.tenantId;
      const pagination = parsePaginationParams(query);

      const result = await repo.query(tenantId, { ...query, size: pagination.size });

      return reply.send({
        data: result.data.map(serializeEvent),
        pagination: {
          ...(result.next_cursor !== undefined && { next_cursor: result.next_cursor }),
          has_more: result.has_more,
          size: result.data.length
        }
      });
    },

    async ingestEvent(request: FastifyRequest, reply: FastifyReply) {
      const body = IngestAuditEventSchema.parse(request.body);

      const event = await repo.insert(body);

      // Fire-and-forget: forward event to analytics service
      if (analyticsServiceUrl) {
        forwardToAnalytics(analyticsServiceUrl, body);
      }

      return reply.status(201).send(serializeEvent(event));
    }
  };
}
