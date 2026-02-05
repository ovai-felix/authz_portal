"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withTenant = withTenant;
async function withTenant(pool, tenantId, fn) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        await client.query("SELECT set_config('app.current_tenant', $1, true)", [tenantId]);
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
    }
    catch (e) {
        await client.query("ROLLBACK");
        throw e;
    }
    finally {
        client.release();
    }
}
