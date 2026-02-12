import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import { withTenant, generateId } from "@idme/common-middleware";

const CreateDomainSchema = z.object({
  name: z.string().min(1).max(100),
  urn_prefix: z.string().min(1).max(200),
  description: z.string().optional(),
  engine_type: z.enum(["internal", "external", "hybrid"]),
  engine_endpoint: z.string().optional(),
  owner_id: z.string().uuid().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const UpdateDomainSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  engine_type: z.enum(["internal", "external", "hybrid"]).optional(),
  engine_endpoint: z.string().optional(),
  is_active: z.boolean().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export async function registerDomainRoutes(
  app: FastifyInstance,
  opts: { pool: Pool }
): Promise<void> {
  const { pool } = opts;

  // List domains
  app.get(
    "/authz/v2/compliance/domains",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.tenantId;

      const result = await withTenant(pool, tenantId, async (client) => {
        return client.query(
          `SELECT * FROM authz.policy_domains ORDER BY name`
        );
      });

      return reply.send({ data: result.rows });
    }
  );

  // Create domain
  app.post(
    "/authz/v2/compliance/domains",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.tenantId;
      const input = CreateDomainSchema.parse(request.body);
      const id = generateId("dom");

      const result = await withTenant(pool, tenantId, async (client) => {
        return client.query(
          `INSERT INTO authz.policy_domains
           (id, tenant_id, name, urn_prefix, description, engine_type, engine_endpoint, owner_id, metadata)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING *`,
          [
            id,
            tenantId,
            input.name,
            input.urn_prefix,
            input.description ?? null,
            input.engine_type,
            input.engine_endpoint ?? null,
            input.owner_id ?? null,
            JSON.stringify(input.metadata ?? {}),
          ]
        );
      });

      return reply.status(201).send(result.rows[0]);
    }
  );

  // Get domain by ID
  app.get(
    "/authz/v2/compliance/domains/:domainId",
    async (request: FastifyRequest<{ Params: { domainId: string } }>, reply: FastifyReply) => {
      const tenantId = request.tenantId;
      const { domainId } = request.params;

      const result = await withTenant(pool, tenantId, async (client) => {
        return client.query(
          `SELECT * FROM authz.policy_domains WHERE id = $1`,
          [domainId]
        );
      });

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: "Domain not found" });
      }

      return reply.send(result.rows[0]);
    }
  );

  // Update domain
  app.put(
    "/authz/v2/compliance/domains/:domainId",
    async (request: FastifyRequest<{ Params: { domainId: string } }>, reply: FastifyReply) => {
      const tenantId = request.tenantId;
      const { domainId } = request.params;
      const input = UpdateDomainSchema.parse(request.body);

      const sets: string[] = [];
      const vals: unknown[] = [];
      let idx = 1;

      if (input.name !== undefined) { sets.push(`name = $${idx++}`); vals.push(input.name); }
      if (input.description !== undefined) { sets.push(`description = $${idx++}`); vals.push(input.description); }
      if (input.engine_type !== undefined) { sets.push(`engine_type = $${idx++}`); vals.push(input.engine_type); }
      if (input.engine_endpoint !== undefined) { sets.push(`engine_endpoint = $${idx++}`); vals.push(input.engine_endpoint); }
      if (input.is_active !== undefined) { sets.push(`is_active = $${idx++}`); vals.push(input.is_active); }
      if (input.metadata !== undefined) { sets.push(`metadata = $${idx++}`); vals.push(JSON.stringify(input.metadata)); }

      if (sets.length === 0) {
        return reply.status(400).send({ error: "No fields to update" });
      }

      sets.push(`updated_at = now()`);
      vals.push(domainId);

      const result = await withTenant(pool, tenantId, async (client) => {
        return client.query(
          `UPDATE authz.policy_domains SET ${sets.join(", ")} WHERE id = $${idx} RETURNING *`,
          vals
        );
      });

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: "Domain not found" });
      }

      return reply.send(result.rows[0]);
    }
  );

  // Delete domain
  app.delete(
    "/authz/v2/compliance/domains/:domainId",
    async (request: FastifyRequest<{ Params: { domainId: string } }>, reply: FastifyReply) => {
      const tenantId = request.tenantId;
      const { domainId } = request.params;

      await withTenant(pool, tenantId, async (client) => {
        return client.query(
          `DELETE FROM authz.policy_domains WHERE id = $1`,
          [domainId]
        );
      });

      return reply.status(204).send();
    }
  );
}
