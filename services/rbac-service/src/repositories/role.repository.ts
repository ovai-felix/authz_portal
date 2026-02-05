import { Pool } from "pg";
import { withTenant, decodeCursor, encodeCursor } from "@idme/common-middleware";
import { CreateRoleRequest, UpdateRoleRequest } from "../schemas/role.schemas";

export interface RoleRow {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  metadata: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface RolePermissionRow {
  role_id: string;
  permission_id: string;
  scope: string;
  created_at: Date;
}

export interface PaginatedRoles {
  data: RoleRow[];
  next_cursor?: string;
  has_more: boolean;
}

export class RoleRepository {
  constructor(private pool: Pool) {}

  async list(
    tenantId: string,
    cursor?: string,
    size: number = 25
  ): Promise<PaginatedRoles> {
    return withTenant(this.pool, tenantId, async (client) => {
      const fetchSize = size + 1; // fetch one extra to check has_more

      let result;
      if (cursor) {
        const decoded = decodeCursor(cursor);
        const [cursorTime, cursorId] = decoded.split("|");
        result = await client.query<RoleRow>(
          `SELECT * FROM authz.roles
           WHERE (created_at, id) < ($1::timestamptz, $2::uuid)
           ORDER BY created_at DESC, id DESC
           LIMIT $3`,
          [cursorTime, cursorId, fetchSize]
        );
      } else {
        result = await client.query<RoleRow>(
          `SELECT * FROM authz.roles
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

  async create(tenantId: string, input: CreateRoleRequest): Promise<RoleRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<RoleRow>(
        `INSERT INTO authz.roles (tenant_id, name, description, metadata)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [tenantId, input.name, input.description ?? null, JSON.stringify(input.metadata ?? {})]
      );
      return result.rows[0];
    });
  }

  async findById(tenantId: string, roleId: string): Promise<RoleRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<RoleRow>(
        `SELECT * FROM authz.roles WHERE id = $1`,
        [roleId]
      );
      return result.rows[0] ?? null;
    });
  }

  async update(tenantId: string, roleId: string, input: UpdateRoleRequest): Promise<RoleRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const sets: string[] = [];
      const values: unknown[] = [];
      let paramIdx = 1;

      if (input.name !== undefined) {
        sets.push(`name = $${paramIdx++}`);
        values.push(input.name);
      }
      if (input.description !== undefined) {
        sets.push(`description = $${paramIdx++}`);
        values.push(input.description);
      }
      if (input.metadata !== undefined) {
        sets.push(`metadata = $${paramIdx++}`);
        values.push(JSON.stringify(input.metadata));
      }

      if (sets.length === 0) {
        return this.findById(tenantId, roleId);
      }

      values.push(roleId);
      const result = await client.query<RoleRow>(
        `UPDATE authz.roles SET ${sets.join(", ")} WHERE id = $${paramIdx} RETURNING *`,
        values
      );
      return result.rows[0] ?? null;
    });
  }

  async replacePermissions(
    tenantId: string,
    roleId: string,
    permissions: Array<{ permission_id: string; scope: string }>
  ): Promise<RolePermissionRow[]> {
    return withTenant(this.pool, tenantId, async (client) => {
      await client.query("BEGIN");

      try {
        // Delete existing permissions for this role
        await client.query(
          `DELETE FROM authz.role_permissions WHERE role_id = $1`,
          [roleId]
        );

        if (permissions.length === 0) {
          await client.query("COMMIT");
          return [];
        }

        // Insert new permissions
        const valueStrings: string[] = [];
        const values: unknown[] = [];
        let paramIdx = 1;

        for (const perm of permissions) {
          valueStrings.push(`($${paramIdx++}, $${paramIdx++}, $${paramIdx++})`);
          values.push(roleId, perm.permission_id, perm.scope);
        }

        const result = await client.query<RolePermissionRow>(
          `INSERT INTO authz.role_permissions (role_id, permission_id, scope)
           VALUES ${valueStrings.join(", ")}
           RETURNING *`,
          values
        );

        await client.query("COMMIT");
        return result.rows;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    });
  }
}
