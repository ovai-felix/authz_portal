import { Pool } from "pg";
import { withTenant, decodeCursor, encodeCursor } from "@idme/common-middleware";
import { CreateABACPolicyRequest, UpdateABACPolicyRequest } from "../schemas/abac.schemas";

export interface ABACPolicyRow {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  priority: number;
  effect: string;
  resource_pattern: string;
  action_pattern: string;
  enabled: boolean;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface ABACConditionRow {
  id: string;
  policy_id: string;
  attribute_source: string;
  attribute_key: string;
  operator: string;
  value: unknown;
  created_at: Date;
}

export interface ABACPolicyWithConditions extends ABACPolicyRow {
  conditions: ABACConditionRow[];
}

export interface PaginatedABACPolicies {
  data: ABACPolicyRow[];
  next_cursor?: string;
  has_more: boolean;
}

export class ABACRepository {
  constructor(private pool: Pool) {}

  async list(
    tenantId: string,
    cursor?: string,
    size: number = 25
  ): Promise<PaginatedABACPolicies> {
    return withTenant(this.pool, tenantId, async (client) => {
      const fetchSize = size + 1;

      let result;
      if (cursor) {
        const decoded = decodeCursor(cursor);
        const [cursorTime, cursorId] = decoded.split("|");
        result = await client.query<ABACPolicyRow>(
          `SELECT * FROM authz.abac_policies
           WHERE (created_at, id) < ($1::timestamptz, $2::uuid)
           ORDER BY created_at DESC, id DESC
           LIMIT $3`,
          [cursorTime, cursorId, fetchSize]
        );
      } else {
        result = await client.query<ABACPolicyRow>(
          `SELECT * FROM authz.abac_policies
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

  async findById(tenantId: string, policyId: string): Promise<ABACPolicyWithConditions | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const policyResult = await client.query<ABACPolicyRow>(
        `SELECT * FROM authz.abac_policies WHERE id = $1`,
        [policyId]
      );

      if (policyResult.rows.length === 0) return null;

      const policy = policyResult.rows[0];
      const conditionsResult = await client.query<ABACConditionRow>(
        `SELECT * FROM authz.abac_conditions WHERE policy_id = $1 ORDER BY id`,
        [policyId]
      );

      return { ...policy, conditions: conditionsResult.rows };
    });
  }

  async create(
    tenantId: string,
    input: CreateABACPolicyRequest
  ): Promise<ABACPolicyWithConditions> {
    return withTenant(this.pool, tenantId, async (client) => {
      const policyResult = await client.query<ABACPolicyRow>(
        `INSERT INTO authz.abac_policies (tenant_id, name, description, priority, effect, resource_pattern, action_pattern, enabled, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          tenantId, input.name, input.description ?? null, input.priority,
          input.effect, input.resource_pattern, input.action_pattern,
          input.enabled, input.created_by
        ]
      );

      const policy = policyResult.rows[0];
      const conditions: ABACConditionRow[] = [];

      for (const cond of input.conditions) {
        const condResult = await client.query<ABACConditionRow>(
          `INSERT INTO authz.abac_conditions (policy_id, attribute_source, attribute_key, operator, value)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [policy.id, cond.attribute_source, cond.attribute_key, cond.operator, JSON.stringify(cond.value)]
        );
        conditions.push(condResult.rows[0]);
      }

      return { ...policy, conditions };
    });
  }

  async update(
    tenantId: string,
    policyId: string,
    input: UpdateABACPolicyRequest
  ): Promise<ABACPolicyWithConditions | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      // Check existence
      const existing = await client.query<ABACPolicyRow>(
        `SELECT * FROM authz.abac_policies WHERE id = $1`,
        [policyId]
      );
      if (existing.rows.length === 0) return null;

      // Build dynamic update
      const sets: string[] = [];
      const values: unknown[] = [];
      let idx = 1;

      if (input.name !== undefined) { sets.push(`name = $${idx++}`); values.push(input.name); }
      if (input.description !== undefined) { sets.push(`description = $${idx++}`); values.push(input.description); }
      if (input.priority !== undefined) { sets.push(`priority = $${idx++}`); values.push(input.priority); }
      if (input.effect !== undefined) { sets.push(`effect = $${idx++}`); values.push(input.effect); }
      if (input.resource_pattern !== undefined) { sets.push(`resource_pattern = $${idx++}`); values.push(input.resource_pattern); }
      if (input.action_pattern !== undefined) { sets.push(`action_pattern = $${idx++}`); values.push(input.action_pattern); }
      if (input.enabled !== undefined) { sets.push(`enabled = $${idx++}`); values.push(input.enabled); }

      let policy: ABACPolicyRow;
      if (sets.length > 0) {
        values.push(policyId);
        const updateResult = await client.query<ABACPolicyRow>(
          `UPDATE authz.abac_policies SET ${sets.join(", ")} WHERE id = $${idx} RETURNING *`,
          values
        );
        policy = updateResult.rows[0];
      } else {
        policy = existing.rows[0];
      }

      // Replace conditions if provided
      if (input.conditions !== undefined) {
        await client.query(`DELETE FROM authz.abac_conditions WHERE policy_id = $1`, [policyId]);
        const conditions: ABACConditionRow[] = [];
        for (const cond of input.conditions) {
          const condResult = await client.query<ABACConditionRow>(
            `INSERT INTO authz.abac_conditions (policy_id, attribute_source, attribute_key, operator, value)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [policyId, cond.attribute_source, cond.attribute_key, cond.operator, JSON.stringify(cond.value)]
          );
          conditions.push(condResult.rows[0]);
        }
        return { ...policy, conditions };
      }

      // Return with existing conditions
      const conditionsResult = await client.query<ABACConditionRow>(
        `SELECT * FROM authz.abac_conditions WHERE policy_id = $1 ORDER BY id`,
        [policyId]
      );
      return { ...policy, conditions: conditionsResult.rows };
    });
  }

  async delete(tenantId: string, policyId: string): Promise<boolean> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query(
        `DELETE FROM authz.abac_policies WHERE id = $1`,
        [policyId]
      );
      return (result.rowCount ?? 0) > 0;
    });
  }
}
