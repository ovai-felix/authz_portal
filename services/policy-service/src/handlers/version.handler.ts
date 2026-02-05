import { FastifyRequest, FastifyReply } from "fastify";
import { PolicyRepository } from "../repositories/policy.repository";
import { AuditEmitter } from "../services/audit-emitter";
import { DiffService } from "../services/diff.service";
import {
  DiffQuerySchema,
  RollbackRequestSchema,
  VersionParamSchema,
  VersionListQuerySchema,
} from "../schemas/diff.schemas";
import { PolicyIdParamSchema } from "../schemas/policy.schemas";
import { notFound, badRequest, toPublicId, stripPrefix, parsePaginationParams } from "@idme/common-middleware";

export function createVersionHandlers(repo: PolicyRepository, auditEmitter: AuditEmitter) {
  const diffService = new DiffService();

  return {
    async listVersions(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const tenantId = request.tenantId;

      const policy = await repo.findById(tenantId, policyId);
      if (!policy) {
        throw notFound(`Policy '${rawId}' not found`);
      }

      const versions = await repo.listVersions(tenantId, policyId);

      return reply.send({
        data: versions.map((v) => ({
          id: toPublicId("pv", v.id),
          version: v.version,
          change_notes: v.change_notes,
          hash: v.hash,
          approved_by: v.approved_by,
          approved_at: v.approved_at,
          created_by: v.created_by,
          created_at: v.created_at,
          revision: v.revision,
        })),
      });
    },

    async getVersion(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId, version } = VersionParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const tenantId = request.tenantId;

      const versionRow = await repo.getVersion(tenantId, policyId, version);
      if (!versionRow) {
        throw notFound(`Version ${version} of policy '${rawId}' not found`);
      }

      return reply.send({
        id: toPublicId("pv", versionRow.id),
        version: versionRow.version,
        definition_yaml: versionRow.definition_yaml,
        change_notes: versionRow.change_notes,
        hash: versionRow.hash,
        approved_by: versionRow.approved_by,
        approved_at: versionRow.approved_at,
        created_by: versionRow.created_by,
        created_at: versionRow.created_at,
        revision: versionRow.revision,
      });
    },

    async diffVersions(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const { from, to } = DiffQuerySchema.parse(request.query);
      const tenantId = request.tenantId;

      const [fromVersion, toVersion] = await Promise.all([
        repo.getVersion(tenantId, policyId, from),
        repo.getVersion(tenantId, policyId, to),
      ]);

      if (!fromVersion) throw notFound(`Version ${from} not found`);
      if (!toVersion) throw notFound(`Version ${to} not found`);

      const result = diffService.diff(fromVersion.definition_yaml, toVersion.definition_yaml);

      return reply.send({
        from_version: from,
        to_version: to,
        ...result,
      });
    },

    async rollback(request: FastifyRequest, reply: FastifyReply) {
      const { policyId: rawId } = PolicyIdParamSchema.parse(request.params);
      const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
      const body = RollbackRequestSchema.parse(request.body);
      const tenantId = request.tenantId;

      const targetVersion = await repo.getVersion(tenantId, policyId, body.target_version);
      if (!targetVersion) {
        throw notFound(`Version ${body.target_version} not found`);
      }

      const newVersion = await repo.createVersionFromRollback(
        tenantId,
        policyId,
        targetVersion.definition_yaml,
        body.change_notes ?? `Rollback to version ${body.target_version}`,
        body.created_by
      );

      if (!newVersion) {
        throw badRequest("Failed to create rollback version");
      }

      auditEmitter.emit({
        tenant_id: tenantId,
        entity_type: "policy",
        entity_id: policyId,
        event_type: "policy.rolled_back",
        payload: { target_version: body.target_version, new_version: newVersion.version },
      });

      return reply.status(201).send({
        id: toPublicId("pv", newVersion.id),
        version: newVersion.version,
        definition_yaml: newVersion.definition_yaml,
        change_notes: newVersion.change_notes,
        hash: newVersion.hash,
        created_by: newVersion.created_by,
        created_at: newVersion.created_at,
        revision: newVersion.revision,
      });
    },
  };
}
