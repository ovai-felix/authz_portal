import { Pool } from "pg";
import { withTenant } from "@idme/common-middleware";

interface DomainInfo {
  id: string;
  name: string;
  urn_prefix: string;
  engine_type: string;
  engine_endpoint: string | null;
  is_active: boolean;
}

interface CrossDomainResult {
  resolution: "delegated" | "denied" | "allowed" | "error";
  source_domain: string;
  target_domain: string;
  latency_ms: number;
  trace: Record<string, unknown>;
}

export class CrossDomainResolver {
  constructor(private pool: Pool) {}

  /**
   * Resolve a resource URN across domains. If the resource belongs to a different
   * domain, delegate the authorization check to that domain's engine.
   */
  async resolve(
    tenantId: string,
    resourceUrn: string,
    action: string,
    sourceDomain: string
  ): Promise<CrossDomainResult> {
    const start = performance.now();

    // Find the target domain by matching URN prefix
    const targetDomain = await this.findDomainForUrn(tenantId, resourceUrn);

    if (!targetDomain) {
      return {
        resolution: "error",
        source_domain: sourceDomain,
        target_domain: "unknown",
        latency_ms: performance.now() - start,
        trace: { error: "No domain found for resource URN" },
      };
    }

    if (!targetDomain.is_active) {
      return {
        resolution: "denied",
        source_domain: sourceDomain,
        target_domain: targetDomain.name,
        latency_ms: performance.now() - start,
        trace: { reason: "Target domain is inactive" },
      };
    }

    // Same domain — no cross-domain delegation needed
    if (targetDomain.name === sourceDomain) {
      return {
        resolution: "allowed",
        source_domain: sourceDomain,
        target_domain: targetDomain.name,
        latency_ms: performance.now() - start,
        trace: { reason: "Same domain, no delegation required" },
      };
    }

    // External domain — delegate to remote engine
    if (targetDomain.engine_type === "external" && targetDomain.engine_endpoint) {
      try {
        const result = await this.delegateToRemote(
          targetDomain.engine_endpoint,
          resourceUrn,
          action,
          tenantId
        );

        const latencyMs = performance.now() - start;
        await this.logResolution(tenantId, {
          source_domain: sourceDomain,
          target_domain: targetDomain.name,
          resource_urn: resourceUrn,
          action,
          resolution: result.allowed ? "allowed" : "denied",
          latency_ms: latencyMs,
        });

        return {
          resolution: result.allowed ? "delegated" : "denied",
          source_domain: sourceDomain,
          target_domain: targetDomain.name,
          latency_ms: latencyMs,
          trace: { remote_result: result },
        };
      } catch (err) {
        const latencyMs = performance.now() - start;
        await this.logResolution(tenantId, {
          source_domain: sourceDomain,
          target_domain: targetDomain.name,
          resource_urn: resourceUrn,
          action,
          resolution: "error",
          latency_ms: latencyMs,
        });

        return {
          resolution: "error",
          source_domain: sourceDomain,
          target_domain: targetDomain.name,
          latency_ms: latencyMs,
          trace: { error: String(err) },
        };
      }
    }

    // Internal or hybrid — allow (handled by local engine)
    const latencyMs = performance.now() - start;
    return {
      resolution: "delegated",
      source_domain: sourceDomain,
      target_domain: targetDomain.name,
      latency_ms: latencyMs,
      trace: { reason: "Delegated to internal engine" },
    };
  }

  private async findDomainForUrn(
    tenantId: string,
    resourceUrn: string
  ): Promise<DomainInfo | null> {
    const result = await withTenant(this.pool, tenantId, async (client) => {
      return client.query<DomainInfo>(
        `SELECT id, name, urn_prefix, engine_type, engine_endpoint, is_active
         FROM authz.policy_domains
         WHERE $1 LIKE urn_prefix || '%'
         ORDER BY LENGTH(urn_prefix) DESC
         LIMIT 1`,
        [resourceUrn]
      );
    });

    return result.rows[0] ?? null;
  }

  private async delegateToRemote(
    endpoint: string,
    resourceUrn: string,
    action: string,
    tenantId: string
  ): Promise<{ allowed: boolean }> {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-authz-tenant-id": tenantId,
      },
      body: JSON.stringify({ resource_urn: resourceUrn, action }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      throw new Error(`Remote engine returned ${res.status}`);
    }

    return res.json();
  }

  private async logResolution(
    tenantId: string,
    data: {
      source_domain: string;
      target_domain: string;
      resource_urn: string;
      action: string;
      resolution: string;
      latency_ms: number;
    }
  ): Promise<void> {
    try {
      await withTenant(this.pool, tenantId, async (client) => {
        await client.query(
          `INSERT INTO authz.cross_domain_resolutions
           (tenant_id, source_domain, target_domain, resource_urn, action, resolution, latency_ms)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            tenantId,
            data.source_domain,
            data.target_domain,
            data.resource_urn,
            data.action,
            data.resolution,
            data.latency_ms,
          ]
        );
      });
    } catch {
      // Fire-and-forget logging
    }
  }
}
