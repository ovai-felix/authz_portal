"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComplianceRepository = void 0;
const common_middleware_1 = require("@idme/common-middleware");
class ComplianceRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async listFrameworks() {
        const result = await this.pool.query(`SELECT * FROM authz.compliance_frameworks ORDER BY code`);
        return result.rows;
    }
    async getFrameworkByCode(code) {
        const result = await this.pool.query(`SELECT * FROM authz.compliance_frameworks WHERE code = $1`, [code]);
        return result.rows[0] ?? null;
    }
    async getControlsByFramework(frameworkId) {
        const result = await this.pool.query(`SELECT * FROM authz.compliance_controls WHERE framework_id = $1 ORDER BY control_id`, [frameworkId]);
        return result.rows;
    }
    async createValidation(tenantId, input) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`INSERT INTO authz.compliance_validations
         (tenant_id, policy_id, framework_id, score, compliant, total_controls, passed_controls, failed_controls, definition_yaml, validated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`, [
                tenantId,
                input.policy_id,
                input.framework_id,
                input.score,
                input.compliant,
                input.total_controls,
                input.passed_controls,
                input.failed_controls,
                input.definition_yaml,
                input.validated_by ?? null,
            ]);
            return result.rows[0];
        });
    }
    async createFindings(tenantId, validationId, findings) {
        if (findings.length === 0)
            return [];
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const values = [];
            const placeholders = [];
            let idx = 1;
            for (const f of findings) {
                placeholders.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`);
                values.push(validationId, tenantId, f.control_id, f.control_title, f.severity, f.status, f.message, f.remediation ?? null, f.auto_fixable, f.fix_type ?? null);
            }
            const result = await client.query(`INSERT INTO authz.compliance_findings
         (validation_id, tenant_id, control_id, control_title, severity, status, message, remediation, auto_fixable, fix_type)
         VALUES ${placeholders.join(", ")}
         RETURNING *`, values);
            return result.rows;
        });
    }
    async listValidations(tenantId, opts) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const size = opts.size ?? 25;
            const fetchSize = size + 1;
            const conditions = [];
            const values = [];
            let paramIdx = 1;
            if (opts.policy_id) {
                const policyId = opts.policy_id.startsWith("pol_")
                    ? opts.policy_id.slice(4)
                    : opts.policy_id;
                conditions.push(`v.policy_id = $${paramIdx++}::uuid`);
                values.push(policyId);
            }
            if (opts.framework_code) {
                conditions.push(`f.code = $${paramIdx++}`);
                values.push(opts.framework_code);
            }
            if (opts.cursor) {
                const decoded = (0, common_middleware_1.decodeCursor)(opts.cursor);
                const [cursorTime, cursorId] = decoded.split("|");
                conditions.push(`(v.created_at, v.id) < ($${paramIdx++}::timestamptz, $${paramIdx++}::uuid)`);
                values.push(cursorTime, cursorId);
            }
            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
            values.push(fetchSize);
            const result = await client.query(`SELECT v.*, f.code AS framework_code, f.name AS framework_name
         FROM authz.compliance_validations v
         JOIN authz.compliance_frameworks f ON f.id = v.framework_id
         ${whereClause}
         ORDER BY v.created_at DESC, v.id DESC
         LIMIT $${paramIdx}`, values);
            const hasMore = result.rows.length > size;
            const data = hasMore ? result.rows.slice(0, size) : result.rows;
            const nextCursor = hasMore && data.length > 0
                ? (0, common_middleware_1.encodeCursor)(`${data[data.length - 1].created_at.toISOString()}|${data[data.length - 1].id}`)
                : undefined;
            return { data, next_cursor: nextCursor, has_more: hasMore };
        });
    }
    async getValidation(tenantId, validationId) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`SELECT v.*, f.code AS framework_code, f.name AS framework_name
         FROM authz.compliance_validations v
         JOIN authz.compliance_frameworks f ON f.id = v.framework_id
         WHERE v.id = $1`, [validationId]);
            return result.rows[0] ?? null;
        });
    }
    async getFindings(tenantId, validationId) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`SELECT * FROM authz.compliance_findings
         WHERE validation_id = $1
         ORDER BY
           CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
           control_id`, [validationId]);
            return result.rows;
        });
    }
    async createAutoFix(tenantId, input) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const result = await client.query(`INSERT INTO authz.compliance_auto_fixes
         (tenant_id, validation_id, policy_id, fix_type, control_id, original_yaml, fixed_yaml, applied_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`, [
                tenantId,
                input.validation_id ?? null,
                input.policy_id,
                input.fix_type,
                input.control_id,
                input.original_yaml,
                input.fixed_yaml,
                input.applied_by ?? null,
            ]);
            return result.rows[0];
        });
    }
    async recordScoreHistory(tenantId, frameworkId, policyId, score, compliant) {
        await (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            await client.query(`INSERT INTO authz.compliance_score_history
         (tenant_id, framework_id, policy_id, score, compliant)
         VALUES ($1, $2, $3, $4, $5)`, [tenantId, frameworkId, policyId, score, compliant]);
        });
    }
    async getScoreHistory(tenantId, opts) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const conditions = [];
            const values = [];
            let paramIdx = 1;
            const days = opts.days ?? 30;
            conditions.push(`h.recorded_at >= NOW() - INTERVAL '${days} days'`);
            if (opts.policy_id) {
                const policyId = opts.policy_id.startsWith("pol_")
                    ? opts.policy_id.slice(4)
                    : opts.policy_id;
                conditions.push(`h.policy_id = $${paramIdx++}::uuid`);
                values.push(policyId);
            }
            if (opts.framework_code) {
                conditions.push(`f.code = $${paramIdx++}`);
                values.push(opts.framework_code);
            }
            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
            const result = await client.query(`SELECT f.code AS framework_code, f.name AS framework_name, h.score, h.compliant, h.recorded_at
         FROM authz.compliance_score_history h
         JOIN authz.compliance_frameworks f ON f.id = h.framework_id
         ${whereClause}
         ORDER BY h.recorded_at DESC
         LIMIT 500`, values);
            return result.rows;
        });
    }
    async getAggregateScores(tenantId, opts) {
        return (0, common_middleware_1.withTenant)(this.pool, tenantId, async (client) => {
            const conditions = [];
            const values = [];
            let paramIdx = 1;
            if (opts.policy_id) {
                const policyId = opts.policy_id.startsWith("pol_")
                    ? opts.policy_id.slice(4)
                    : opts.policy_id;
                conditions.push(`v.policy_id = $${paramIdx++}::uuid`);
                values.push(policyId);
            }
            if (opts.framework_code) {
                conditions.push(`f.code = $${paramIdx++}`);
                values.push(opts.framework_code);
            }
            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
            const result = await client.query(`SELECT DISTINCT ON (f.code)
           f.code AS framework_code,
           f.name AS framework_name,
           v.score AS latest_score,
           v.compliant,
           v.created_at AS last_validated,
           (SELECT COUNT(*) FROM authz.compliance_validations v2 WHERE v2.framework_id = f.id AND v2.tenant_id = v.tenant_id)::int AS validation_count
         FROM authz.compliance_validations v
         JOIN authz.compliance_frameworks f ON f.id = v.framework_id
         ${whereClause}
         ORDER BY f.code, v.created_at DESC`, values);
            return result.rows;
        });
    }
}
exports.ComplianceRepository = ComplianceRepository;
