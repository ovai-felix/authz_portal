import { FastifyRequest, FastifyReply } from "fastify";
import { TemplateRepository } from "../repositories/template.repository";
import {
  CreateTemplateSchema,
  ListTemplatesQuerySchema,
  TemplateIdParamSchema,
  UseTemplateSchema,
} from "../schemas/template.schemas";
import { notFound, parsePaginationParams } from "@idme/common-middleware";

export function createTemplateHandlers(repo: TemplateRepository) {
  return {
    async listTemplates(request: FastifyRequest, reply: FastifyReply) {
      const query = ListTemplatesQuerySchema.parse(request.query);
      const { cursor, size } = parsePaginationParams({ cursor: query.cursor, size: query.size });
      const result = await repo.list({ ...query, cursor, size });

      return reply.send({
        data: result.data.map((t) => ({
          id: t.id,
          name: t.name,
          description: t.description,
          category: t.category,
          industry: t.industry,
          compliance_frameworks: t.compliance_frameworks,
          usage_count: t.usage_count,
          is_official: t.is_official,
          created_at: t.created_at,
        })),
        pagination: { next_cursor: result.next_cursor, has_more: result.has_more, size: result.data.length },
      });
    },

    async getTemplate(request: FastifyRequest, reply: FastifyReply) {
      const { templateId } = TemplateIdParamSchema.parse(request.params);
      const template = await repo.getById(templateId);
      if (!template) throw notFound(`Template '${templateId}' not found`);
      return reply.send(template);
    },

    async createTemplate(request: FastifyRequest, reply: FastifyReply) {
      const body = CreateTemplateSchema.parse(request.body);
      const template = await repo.create(body);
      return reply.status(201).send(template);
    },

    async useTemplate(request: FastifyRequest, reply: FastifyReply) {
      const { templateId } = TemplateIdParamSchema.parse(request.params);
      const template = await repo.getById(templateId);
      if (!template) throw notFound(`Template '${templateId}' not found`);

      await repo.incrementUsage(templateId);

      return reply.send({
        template_id: template.id,
        name: template.name,
        definition_yaml: template.definition_yaml,
        scenarios: template.scenarios,
      });
    },
  };
}
