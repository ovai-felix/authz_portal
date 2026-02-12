import { Pool, PoolClient } from "pg";
import { withTenant, computeHash, decodeCursor, encodeCursor } from "@idme/common-middleware";
import { CreatePolicyRequest, UpdatePolicyVersionRequest, PolicyStatus } from "../schemas/policy.schemas";

export interface PolicyRow {
  id: string;
  tenant_id: string;
  type: string;
  name: string;
  status: string;
  hash: string;
  current_version: number;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  urn: string | null;
  domain: string | null;
  deprecated_at: Date | null;
  deprecated_by: string | null;
  replacement_policy_id: string | null;
  tags: string[];
}

export interface PolicyVersionRow {
  id: string;
  policy_id: string;
  version: number;
  definition_yaml: string;
  change_notes: string | null;
  hash: string;
  approved_by: string | null;
  approved_at: Date | null;
  created_by: string;
  created_at: Date;
  revision: number;
}

export interface PolicyWithVersion extends PolicyRow {
  current_version_detail: PolicyVersionRow | null;
}

export interface PaginatedPolicies {
  data: PolicyRow[];
  next_cursor?: string;
  has_more: boolean;
}

export class PolicyRepository {
  constructor(private pool: Pool) {}

  async list(
    tenantId: string,
    cursor?: string,
    size: number = 25
  ): Promise<PaginatedPolicies> {
    return withTenant(this.pool, tenantId, async (client) => {
      const fetchSize = size + 1;

      let result;
      if (cursor) {
        const decoded = decodeCursor(cursor);
        const [cursorTime, cursorId] = decoded.split("|");
        result = await client.query<PolicyRow>(
          `SELECT * FROM authz.policies
           WHERE (created_at, id) < ($1::timestamptz, $2::uuid)
           ORDER BY created_at DESC, id DESC
           LIMIT $3`,
          [cursorTime, cursorId, fetchSize]
        );
      } else {
        result = await client.query<PolicyRow>(
          `SELECT * FROM authz.policies
           ORDER BY created_at DESC, id DESC
           LIMIT $1`,
          [fetchSize]
        );
      }

      const hasMore = result.rows.length > size;
      const data = hasMore ? result.rows.slice(0, size) : result.rows;
      const nextCursor = hasMore && data.length > 0
        ? encodeCursor(`${data[data.length - 1].created_at.toISOString()}|${data[data.length - 1].id}`)
        : undefined;

      return { data, next_cursor: nextCursor, has_more: hasMore };
    });
  }

  async create(
    tenantId: string,
    input: CreatePolicyRequest
  ): Promise<PolicyWithVersion> {
    return withTenant(this.pool, tenantId, async (client) => {
      const versionHash = computeHash(input.definition_yaml);
      const policyHash = computeHash(
        JSON.stringify({ name: input.name, type: input.type, version: 1 })
      );

      const policyResult = await client.query<PolicyRow>(
        `INSERT INTO authz.policies (tenant_id, type, name, status, hash, current_version, created_by)
         VALUES ($1, $2, $3, 'draft', $4, 1, $5)
         RETURNING *`,
        [tenantId, input.type, input.name, policyHash, input.created_by]
      );

      const policy = policyResult.rows[0];

      const versionResult = await client.query<PolicyVersionRow>(
        `INSERT INTO authz.policy_versions (policy_id, version, definition_yaml, change_notes, hash, created_by)
         VALUES ($1, 1, $2, $3, $4, $5)
         RETURNING *`,
        [policy.id, input.definition_yaml, input.change_notes ?? null, versionHash, input.created_by]
      );

      // Record workflow event
      await client.query(
        `INSERT INTO authz.policy_workflow_events (policy_id, policy_version, event_type, actor_id, metadata)
         VALUES ($1, 1, 'created', $2, $3)`,
        [policy.id, input.created_by, JSON.stringify({ name: input.name, type: input.type })]
      );

      return { ...policy, current_version_detail: versionResult.rows[0] };
    });
  }

  async findById(tenantId: string, policyId: string): Promise<PolicyWithVersion | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const policyResult = await client.query<PolicyRow>(
        `SELECT * FROM authz.policies WHERE id = $1`,
        [policyId]
      );

      if (policyResult.rows.length === 0) {
        return null;
      }

      const policy = policyResult.rows[0];

      const versionResult = await client.query<PolicyVersionRow>(
        `SELECT * FROM authz.policy_versions WHERE policy_id = $1 AND version = $2`,
        [policyId, policy.current_version]
      );

      return {
        ...policy,
        current_version_detail: versionResult.rows[0] ?? null
      };
    });
  }

  async findByName(tenantId: string, name: string): Promise<PolicyRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<PolicyRow>(
        `SELECT * FROM authz.policies WHERE name = $1`,
        [name]
      );
      return result.rows[0] ?? null;
    });
  }

  async updateVersion(
    tenantId: string,
    policyId: string,
    version: number,
    input: UpdatePolicyVersionRequest
  ): Promise<PolicyVersionRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const newHash = computeHash(input.definition_yaml);

      const result = await client.query<PolicyVersionRow>(
        `UPDATE authz.policy_versions
         SET definition_yaml = $1,
             change_notes = $2,
             hash = $3,
             revision = revision + 1
         WHERE policy_id = $4 AND version = $5 AND hash = $6
         RETURNING *`,
        [
          input.definition_yaml,
          input.change_notes ?? null,
          newHash,
          policyId,
          version,
          input.expected_hash
        ]
      );

      if (result.rows.length === 0) {
        return null;
      }

      // Update policy hash
      const policyHash = computeHash(
        JSON.stringify({ policyId, version, revision: result.rows[0].revision })
      );
      await client.query(
        `UPDATE authz.policies SET hash = $1 WHERE id = $2`,
        [policyHash, policyId]
      );

      // Record workflow event
      await client.query(
        `INSERT INTO authz.policy_workflow_events (policy_id, policy_version, event_type, actor_id, metadata)
         VALUES ($1, $2, 'updated', $3, $4)`,
        [policyId, version, input.updated_by, JSON.stringify({ revision: result.rows[0].revision })]
      );

      return result.rows[0];
    });
  }

  async publishVersion(
    tenantId: string,
    policyId: string,
    approvedBy: string
  ): Promise<PolicyWithVersion | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      // Start transaction
      await client.query("BEGIN");

      try {
        // Get the policy
        const policyResult = await client.query<PolicyRow>(
          `SELECT * FROM authz.policies WHERE id = $1 FOR UPDATE`,
          [policyId]
        );

        if (policyResult.rows.length === 0) {
          await client.query("ROLLBACK");
          return null;
        }

        const policy = policyResult.rows[0];

        // Approve the current version
        const now = new Date();
        const versionResult = await client.query<PolicyVersionRow>(
          `UPDATE authz.policy_versions
           SET approved_by = $1, approved_at = $2
           WHERE policy_id = $3 AND version = $4
           RETURNING *`,
          [approvedBy, now, policyId, policy.current_version]
        );

        if (versionResult.rows.length === 0) {
          await client.query("ROLLBACK");
          return null;
        }

        // Update policy status to active
        const updatedPolicyResult = await client.query<PolicyRow>(
          `UPDATE authz.policies SET status = 'active' WHERE id = $1 RETURNING *`,
          [policyId]
        );

        // Record workflow event
        await client.query(
          `INSERT INTO authz.policy_workflow_events (policy_id, policy_version, event_type, actor_id, metadata)
           VALUES ($1, $2, 'published', $3, $4)`,
          [
            policyId,
            policy.current_version,
            approvedBy,
            JSON.stringify({ status: "active", approved_at: now.toISOString() })
          ]
        );

        await client.query("COMMIT");

        return {
          ...updatedPolicyResult.rows[0],
          current_version_detail: versionResult.rows[0]
        };
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    });
  }

  async listVersions(tenantId: string, policyId: string): Promise<PolicyVersionRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<PolicyVersionRow>(
        `SELECT * FROM authz.policy_versions
         WHERE policy_id = $1
         ORDER BY version DESC`,
        [policyId]
      );
      return result.rows;
    });
  }

  async getVersion(tenantId: string, policyId: string, version: number): Promise<PolicyVersionRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<PolicyVersionRow>(
        `SELECT * FROM authz.policy_versions
         WHERE policy_id = $1 AND version = $2`,
        [policyId, version]
      );
      return result.rows[0] ?? null;
    });
  }

  async createVersionFromRollback(
    tenantId: string,
    policyId: string,
    definitionYaml: string,
    changeNotes: string,
    createdBy: string
  ): Promise<PolicyVersionRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      await client.query("BEGIN");

      try {
        // Get current policy to determine next version number
        const policyResult = await client.query<PolicyRow>(
          `SELECT * FROM authz.policies WHERE id = $1 FOR UPDATE`,
          [policyId]
        );

        if (policyResult.rows.length === 0) {
          await client.query("ROLLBACK");
          return null;
        }

        const policy = policyResult.rows[0];
        const newVersion = policy.current_version + 1;
        const versionHash = computeHash(definitionYaml);

        // Create new version as draft
        const versionResult = await client.query<PolicyVersionRow>(
          `INSERT INTO authz.policy_versions (policy_id, version, definition_yaml, change_notes, hash, created_by)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *`,
          [policyId, newVersion, definitionYaml, changeNotes, versionHash, createdBy]
        );

        // Update policy to point to new version and set status to draft
        const policyHash = computeHash(
          JSON.stringify({ policyId, version: newVersion, rollback: true })
        );
        await client.query(
          `UPDATE authz.policies SET current_version = $1, status = 'draft', hash = $2 WHERE id = $3`,
          [newVersion, policyHash, policyId]
        );

        // Record workflow event
        await client.query(
          `INSERT INTO authz.policy_workflow_events (policy_id, policy_version, event_type, actor_id, metadata)
           VALUES ($1, $2, 'rolled_back', $3, $4)`,
          [policyId, newVersion, createdBy, JSON.stringify({ rollback_version: newVersion })]
        );

        await client.query("COMMIT");
        return versionResult.rows[0];
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Lifecycle Transitions
  // ---------------------------------------------------------------------------

  private static readonly VALID_TRANSITIONS: Record<string, string[]> = {
    draft: ["in_review"],
    in_review: ["approved", "draft"],
    approved: ["active", "draft"],
    active: ["shadow", "deprecated", "revoked"],
    shadow: ["active", "deprecated", "revoked"],
    deprecated: ["revoked"],
    revoked: [],
  };

  async transitionStatus(
    tenantId: string,
    policyId: string,
    targetStatus: PolicyStatus,
    actorId: string,
    metadata?: Record<string, unknown>
  ): Promise<PolicyRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      await client.query("BEGIN");
      try {
        const policyResult = await client.query<PolicyRow>(
          `SELECT * FROM authz.policies WHERE id = $1 FOR UPDATE`,
          [policyId]
        );
        if (policyResult.rows.length === 0) {
          await client.query("ROLLBACK");
          return null;
        }

        const policy = policyResult.rows[0];
        const allowed = PolicyRepository.VALID_TRANSITIONS[policy.status] ?? [];
        if (!allowed.includes(targetStatus)) {
          await client.query("ROLLBACK");
          throw new Error(`Invalid transition from '${policy.status}' to '${targetStatus}'`);
        }

        const extraSets: string[] = [];
        const extraValues: unknown[] = [];
        let idx = 4;

        if (targetStatus === "deprecated") {
          extraSets.push(`deprecated_at = now()`);
          extraSets.push(`deprecated_by = $${idx++}`);
          extraValues.push(actorId);
          if (metadata?.replacement_policy_id) {
            extraSets.push(`replacement_policy_id = $${idx++}::uuid`);
            extraValues.push(metadata.replacement_policy_id);
          }
        }

        const setClause = [`status = $2`, ...extraSets].join(", ");

        const updatedResult = await client.query<PolicyRow>(
          `UPDATE authz.policies SET ${setClause} WHERE id = $1 RETURNING *`,
          [policyId, targetStatus, ...extraValues]
        );

        await client.query(
          `INSERT INTO authz.policy_workflow_events (policy_id, policy_version, event_type, actor_id, metadata)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            policyId,
            policy.current_version,
            `status_${targetStatus}`,
            actorId,
            JSON.stringify({ from: policy.status, to: targetStatus, ...(metadata ?? {}) }),
          ]
        );

        await client.query("COMMIT");
        return updatedResult.rows[0];
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    });
  }

  async setUrn(tenantId: string, policyId: string, urn: string): Promise<void> {
    await withTenant(this.pool, tenantId, async (client) => {
      await client.query(`UPDATE authz.policies SET urn = $1 WHERE id = $2`, [urn, policyId]);
    });
  }

  async setTags(tenantId: string, policyId: string, tags: string[]): Promise<void> {
    await withTenant(this.pool, tenantId, async (client) => {
      await client.query(`UPDATE authz.policies SET tags = $1 WHERE id = $2`, [tags, policyId]);
    });
  }
}
