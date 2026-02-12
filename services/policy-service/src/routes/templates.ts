import { FastifyInstance } from "fastify";
import { TemplateRepository } from "../repositories/template.repository";
import { createTemplateHandlers } from "../handlers/template.handler";

export async function registerTemplateRoutes(
  app: FastifyInstance,
  opts: { templateRepo: TemplateRepository }
): Promise<void> {
  const handlers = createTemplateHandlers(opts.templateRepo);

  app.get("/authz/v2/templates", handlers.listTemplates);
  app.post("/authz/v2/templates", handlers.createTemplate);
  app.get("/authz/v2/templates/:templateId", handlers.getTemplate);
  app.post("/authz/v2/templates/:templateId/use", handlers.useTemplate);
}
