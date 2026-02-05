import { Pool } from "pg";
import { AnalyticsRepository } from "../repositories/analytics.repository";

export interface AuditEventPayload {
  tenant_id: string;
  event_type: string;
  entity_type: string;
  entity_id: string;
  payload: Record<string, unknown>;
  timestamp?: string;
}

export class MetricsAggregator {
  constructor(
    private pool: Pool,
    private repo: AnalyticsRepository
  ) {}

  async processEvent(event: AuditEventPayload): Promise<void> {
    const tenantId = event.tenant_id;

    // Extract metrics based on event type
    if (event.event_type.startsWith("authorization.")) {
      await this.processAuthorizationEvent(tenantId, event);
    } else if (event.event_type.startsWith("policy.")) {
      await this.processPolicyEvent(tenantId, event);
    } else if (event.event_type.startsWith("compliance.")) {
      await this.processComplianceEvent(tenantId, event);
    }

    // Always increment total event counter
    await this.repo.incrementMetric(tenantId, "event.total", {
      event_type: event.event_type,
      entity_type: event.entity_type,
    });
  }

  private async processAuthorizationEvent(
    tenantId: string,
    event: AuditEventPayload
  ): Promise<void> {
    const decision = event.payload.decision as string | undefined;
    const latencyMs = event.payload.latency_ms as number | undefined;
    const resource = event.payload.resource as string | undefined;
    const policyId = event.payload.policy_id as string | undefined;

    if (decision === "allow") {
      await this.repo.incrementMetric(tenantId, "request.allowed", { resource });
    } else if (decision === "deny") {
      await this.repo.incrementMetric(tenantId, "request.denied", { resource });
    }

    await this.repo.incrementMetric(tenantId, "request.total");

    if (latencyMs !== undefined) {
      await this.repo.insertMetric(tenantId, {
        metric_name: "request.latency_ms",
        metric_value: latencyMs,
        dimensions: { resource, policy_id: policyId },
      });
    }

    if (policyId && latencyMs !== undefined) {
      await this.repo.insertMetric(tenantId, {
        metric_name: "policy.evaluation_ms",
        metric_value: latencyMs,
        dimensions: {
          policy_id: policyId,
          policy_name: (event.payload.policy_name as string) || "Unknown",
        },
      });
    }
  }

  private async processPolicyEvent(
    tenantId: string,
    event: AuditEventPayload
  ): Promise<void> {
    await this.repo.incrementMetric(tenantId, "policy.change", {
      event_type: event.event_type,
      policy_id: event.entity_id,
    });
  }

  private async processComplianceEvent(
    tenantId: string,
    event: AuditEventPayload
  ): Promise<void> {
    await this.repo.incrementMetric(tenantId, "compliance.validation", {
      event_type: event.event_type,
      framework_code: event.payload.framework_code,
    });

    if (event.payload.score !== undefined) {
      await this.repo.insertMetric(tenantId, {
        metric_name: "compliance.score",
        metric_value: event.payload.score as number,
        dimensions: { framework_code: event.payload.framework_code as string },
      });
    }
  }
}
