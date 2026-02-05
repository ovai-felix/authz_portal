import { Pool } from "pg";
import { withTenant, decodeCursor, encodeCursor } from "@idme/common-middleware";

export interface AssignmentRow {
  id: string;
  user_id: string;
  role_id: string;
  assignment_type: string;
  expires_at: Date | null;
  granted_by: string;
  created_at: Date;
}

export interface PaginatedAssignments {
  data: AssignmentRow[];
  next_cursor?: string;
  has_more: boolean;
}

export class AssignmentRepository {
  constructor(private pool: Pool) {}

  async listByRole(
    tenantId: string,
    roleId: string,
    cursor?: string,
    size: number = 25
  ): Promise<PaginatedAssignments> {
    return withTenant(this.pool, tenantId, async (client) => {
      const fetchSize = size + 1;

      let result;
      if (cursor) {
        const decoded = decodeCursor(cursor);
        const [cursorTime, cursorId] = decoded.split("|");
        result = await client.query<AssignmentRow>(
          `SELECT * FROM authz.user_roles
           WHERE role_id = $1 AND (created_at, id) < ($2::timestamptz, $3::uuid)
           ORDER BY created_at DESC, id DESC
           LIMIT $4`,
          [roleId, cursorTime, cursorId, fetchSize]
        );
      } else {
        result = await client.query<AssignmentRow>(
          `SELECT * FROM authz.user_roles
           WHERE role_id = $1
           ORDER BY created_at DESC, id DESC
           LIMIT $2`,
          [roleId, fetchSize]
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
    input: {
      user_id: string;
      role_id: string;
      assignment_type: string;
      expires_at?: string;
      granted_by: string;
    }
  ): Promise<AssignmentRow> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<AssignmentRow>(
        `INSERT INTO authz.user_roles (user_id, role_id, assignment_type, expires_at, granted_by)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          input.user_id,
          input.role_id,
          input.assignment_type,
          input.expires_at ?? null,
          input.granted_by
        ]
      );
      return result.rows[0];
    });
  }

  async remove(tenantId: string, userId: string, roleId: string): Promise<boolean> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query(
        `DELETE FROM authz.user_roles WHERE user_id = $1 AND role_id = $2`,
        [userId, roleId]
      );
      return (result.rowCount ?? 0) > 0;
    });
  }

  async findById(tenantId: string, assignmentId: string): Promise<AssignmentRow | null> {
    return withTenant(this.pool, tenantId, async (client) => {
      const result = await client.query<AssignmentRow>(
        `SELECT * FROM authz.user_roles WHERE id = $1`,
        [assignmentId]
      );
      return result.rows[0] ?? null;
    });
  }
}
