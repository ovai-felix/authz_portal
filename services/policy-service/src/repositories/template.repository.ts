import { Pool } from "pg";
import { decodeCursor, encodeCursor } from "@idme/common-middleware";
import { CreateTemplate } from "../schemas/template.schemas";

export interface TemplateRow {
  id: string;
  name: string;
  description: string;
  category: string;
  industry: string | null;
  compliance_frameworks: string[];
  definition_yaml: string;
  scenarios: Record<string, unknown>[];
  usage_count: number;
  is_official: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface PaginatedTemplates {
  data: TemplateRow[];
  next_cursor?: string;
  has_more: boolean;
}

export class TemplateRepository {
  constructor(private pool: Pool) {}

  async list(opts: {
    category?: string;
    industry?: string;
    search?: string;
    cursor?: string;
    size?: number;
  }): Promise<PaginatedTemplates> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (opts.category) {
      conditions.push(`category = $${idx++}`);
      values.push(opts.category);
    }
    if (opts.industry) {
      conditions.push(`industry = $${idx++}`);
      values.push(opts.industry);
    }
    if (opts.search) {
      conditions.push(`(name ILIKE $${idx} OR description ILIKE $${idx})`);
      values.push(`%${opts.search}%`);
      idx++;
    }

    const size = opts.size ?? 25;
    const fetchSize = size + 1;

    if (opts.cursor) {
      const decoded = decodeCursor(opts.cursor);
      const [cursorTime, cursorId] = decoded.split("|");
      conditions.push(`(created_at, id) < ($${idx++}::timestamptz, $${idx++}::uuid)`);
      values.push(cursorTime, cursorId);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    values.push(fetchSize);

    const result = await this.pool.query<TemplateRow>(
      `SELECT * FROM authz.policy_templates ${where}
       ORDER BY is_official DESC, usage_count DESC, created_at DESC
       LIMIT $${idx}`,
      values
    );

    const hasMore = result.rows.length > size;
    const data = hasMore ? result.rows.slice(0, size) : result.rows;
    const nextCursor = hasMore && data.length > 0
      ? encodeCursor(`${data[data.length - 1].created_at.toISOString()}|${data[data.length - 1].id}`)
      : undefined;

    return { data, next_cursor: nextCursor, has_more: hasMore };
  }

  async getById(id: string): Promise<TemplateRow | null> {
    const result = await this.pool.query<TemplateRow>(
      `SELECT * FROM authz.policy_templates WHERE id = $1`,
      [id]
    );
    return result.rows[0] ?? null;
  }

  async create(input: CreateTemplate): Promise<TemplateRow> {
    const result = await this.pool.query<TemplateRow>(
      `INSERT INTO authz.policy_templates (name, description, category, industry, compliance_frameworks, definition_yaml, scenarios, is_official)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        input.name,
        input.description,
        input.category,
        input.industry ?? null,
        input.compliance_frameworks ?? [],
        input.definition_yaml,
        JSON.stringify(input.scenarios ?? []),
        input.is_official,
      ]
    );
    return result.rows[0];
  }

  async incrementUsage(id: string): Promise<void> {
    await this.pool.query(
      `UPDATE authz.policy_templates SET usage_count = usage_count + 1 WHERE id = $1`,
      [id]
    );
  }
}
