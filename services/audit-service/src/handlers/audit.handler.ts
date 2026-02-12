import { FastifyRequest, FastifyReply } from "fastify";
import { AuditRepository } from "../repositories/audit.repository";
import {
  IngestAuditEventSchema,
  QueryAuditEventsSchema,
  DecisionEventSchema,
  QueryDecisionEventsSchema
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
    },

    // -----------------------------------------------------------------------
    // Decision Events
    // -----------------------------------------------------------------------

    async listDecisionEvents(request: FastifyRequest, reply: FastifyReply) {
      const query = QueryDecisionEventsSchema.parse(request.query);
      const tenantId = request.tenantId;

      const result = await repo.queryDecisionEvents(tenantId, query);

      return reply.send({
        data: result.data.map((d) => ({
          id: d.id,
          decision_id: d.decision_id,
          principal_hash: d.principal_hash,
          resource_urn: d.resource_urn,
          action: d.action,
          decision: d.decision,
          policy_urn: d.policy_urn,
          enforcement_domain: d.enforcement_domain,
          enforcement_point: d.enforcement_point,
          evaluation_ms: d.evaluation_ms,
          context_attributes_hash: d.context_attributes_hash,
          trace: d.trace,
          caller_type: d.caller_type,
          sdk_version: d.sdk_version,
          created_at: d.created_at,
        })),
        pagination: {
          ...(result.next_cursor !== undefined && { next_cursor: result.next_cursor }),
          has_more: result.has_more,
          size: result.data.length,
        },
      });
    },

    async ingestDecisionEvent(request: FastifyRequest, reply: FastifyReply) {
      const body = DecisionEventSchema.parse(request.body);
      const row = await repo.insertDecisionEvent(body);

      // Fire-and-forget: forward to analytics
      if (analyticsServiceUrl) {
        forwardToAnalytics(analyticsServiceUrl, {
          tenant_id: body.tenant_id,
          entity_type: "decision",
          entity_id: body.decision_id,
          event_type: `decision.${body.decision}`,
          payload: {
            resource_urn: body.resource_urn,
            action: body.action,
            evaluation_ms: body.evaluation_ms,
            enforcement_domain: body.enforcement_domain,
          },
        });
      }

      return reply.status(201).send({
        id: row.id,
        decision_id: row.decision_id,
        decision: row.decision,
        created_at: row.created_at,
      });
    },
  };
}
