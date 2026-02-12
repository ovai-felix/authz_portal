import { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { CatalogRepository } from "../repositories/catalog.repository";
import { ConflictDetector } from "../services/conflict-detector.service";
import { ImpactAnalyzer } from "../services/impact-analyzer.service";
import { notFound, parsePaginationParams } from "@idme/common-middleware";

const CreateCatalogEntrySchema = z.object({
  policy_urn: z.string().min(1),
  name: z.string().min(1).max(255),
  domain: z.enum(["internal", "external", "cross"]).default("internal"),
  source_engine: z.string().optional(),
  compliance_tags: z.array(z.string()).optional(),
  owner_id: z.string().uuid().optional(),
});

const ListCatalogQuerySchema = z.object({
  domain: z.string().optional(),
  cursor: z.string().optional(),
  size: z.coerce.number().int().min(1).max(100).optional(),
});

const GovernanceActionSchema = z.object({
  action_type: z.enum([
    "submitted_for_review", "reviewed", "approved", "rejected",
    "conflict_detected", "conflict_resolved", "published", "deprecated"
  ]),
  actor_id: z.string().uuid().optional(),
  comment: z.string().optional(),
});

const CatalogIdParamSchema = z.object({ id: z.string().uuid() });
const ConflictIdParamSchema = z.object({ conflictId: z.string().uuid() });
const ResolveConflictSchema = z.object({ resolved_by: z.string().uuid() });

export function createCatalogHandlers(
  catalogRepo: CatalogRepository,
  conflictDetector: ConflictDetector,
  impactAnalyzer: ImpactAnalyzer
) {
  return {
    async listCatalog(request: FastifyRequest, reply: FastifyReply) {
      const query = ListCatalogQuerySchema.parse(request.query);
      const { cursor, size } = parsePaginationParams({ cursor: query.cursor, size: query.size });
      const result = await catalogRepo.list(request.tenantId, { ...query, cursor, size });

      return reply.send({
        data: result.data,
        pagination: { next_cursor: result.next_cursor, has_more: result.has_more, size: result.data.length },
      });
    },

    async createCatalogEntry(request: FastifyRequest, reply: FastifyReply) {
      const body = CreateCatalogEntrySchema.parse(request.body);
      const entry = await catalogRepo.createEntry(request.tenantId, body);
      return reply.status(201).send(entry);
    },

    async getCatalogEntry(request: FastifyRequest, reply: FastifyReply) {
      const { id } = CatalogIdParamSchema.parse(request.params);
      const entry = await catalogRepo.getById(request.tenantId, id);
      if (!entry) throw notFound(`Catalog entry '${id}' not found`);

      const history = await catalogRepo.getGovernanceHistory(request.tenantId, id);
      return reply.send({ ...entry, governance_history: history });
    },

    async addGovernanceAction(request: FastifyRequest, reply: FastifyReply) {
      const { id } = CatalogIdParamSchema.parse(request.params);
      const body = GovernanceActionSchema.parse(request.body);

      const entry = await catalogRepo.getById(request.tenantId, id);
      if (!entry) throw notFound(`Catalog entry '${id}' not found`);

      const action = await catalogRepo.addGovernanceAction(request.tenantId, {
        catalog_entry_id: id,
        ...body,
      });
      return reply.status(201).send(action);
    },

    async detectConflicts(request: FastifyRequest, reply: FastifyReply) {
      const conflicts = await conflictDetector.detectConflicts(request.tenantId);
      return reply.send({ conflicts, count: conflicts.length });
    },

    async listConflicts(request: FastifyRequest, reply: FastifyReply) {
      const resolved = (request.query as any)?.resolved === "true";
      const conflicts = await catalogRepo.listConflicts(request.tenantId, { resolved });
      return reply.send({ data: conflicts, count: conflicts.length });
    },

    async resolveConflict(request: FastifyRequest, reply: FastifyReply) {
      const { conflictId } = ConflictIdParamSchema.parse(request.params);
      const { resolved_by } = ResolveConflictSchema.parse(request.body);
      const conflict = await catalogRepo.resolveConflict(request.tenantId, conflictId, resolved_by);
      if (!conflict) throw notFound(`Conflict '${conflictId}' not found`);
      return reply.send(conflict);
    },

    async analyzeImpact(request: FastifyRequest, reply: FastifyReply) {
      const { urn } = z.object({ urn: z.string().min(1) }).parse(request.query);
      const assessment = await impactAnalyzer.analyze(request.tenantId, urn);
      return reply.send(assessment);
    },
  };
}
