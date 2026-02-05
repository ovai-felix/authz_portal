"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsAggregator = void 0;
class MetricsAggregator {
    pool;
    repo;
    constructor(pool, repo) {
        this.pool = pool;
        this.repo = repo;
    }
    async processEvent(event) {
        const tenantId = event.tenant_id;
        // Extract metrics based on event type
        if (event.event_type.startsWith("authorization.")) {
            await this.processAuthorizationEvent(tenantId, event);
        }
        else if (event.event_type.startsWith("policy.")) {
            await this.processPolicyEvent(tenantId, event);
        }
        else if (event.event_type.startsWith("compliance.")) {
            await this.processComplianceEvent(tenantId, event);
        }
        // Always increment total event counter
        await this.repo.incrementMetric(tenantId, "event.total", {
            event_type: event.event_type,
            entity_type: event.entity_type,
        });
    }
    async processAuthorizationEvent(tenantId, event) {
        const decision = event.payload.decision;
        const latencyMs = event.payload.latency_ms;
        const resource = event.payload.resource;
        const policyId = event.payload.policy_id;
        if (decision === "allow") {
            await this.repo.incrementMetric(tenantId, "request.allowed", { resource });
        }
        else if (decision === "deny") {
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
                    policy_name: event.payload.policy_name || "Unknown",
                },
            });
        }
    }
    async processPolicyEvent(tenantId, event) {
        await this.repo.incrementMetric(tenantId, "policy.change", {
            event_type: event.event_type,
            policy_id: event.entity_id,
        });
    }
    async processComplianceEvent(tenantId, event) {
        await this.repo.incrementMetric(tenantId, "compliance.validation", {
            event_type: event.event_type,
            framework_code: event.payload.framework_code,
        });
        if (event.payload.score !== undefined) {
            await this.repo.insertMetric(tenantId, {
                metric_name: "compliance.score",
                metric_value: event.payload.score,
                dimensions: { framework_code: event.payload.framework_code },
            });
        }
    }
}
exports.MetricsAggregator = MetricsAggregator;
