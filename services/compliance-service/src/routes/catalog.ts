import { FastifyInstance } from "fastify";
import { CatalogRepository } from "../repositories/catalog.repository";
import { ConflictDetector } from "../services/conflict-detector.service";
import { ImpactAnalyzer } from "../services/impact-analyzer.service";
import { createCatalogHandlers } from "../handlers/catalog.handler";

export async function registerCatalogRoutes(
  app: FastifyInstance,
  opts: {
    catalogRepo: CatalogRepository;
    conflictDetector: ConflictDetector;
    impactAnalyzer: ImpactAnalyzer;
  }
): Promise<void> {
  const handlers = createCatalogHandlers(opts.catalogRepo, opts.conflictDetector, opts.impactAnalyzer);

  app.get("/authz/v2/compliance/catalog", handlers.listCatalog);
  app.post("/authz/v2/compliance/catalog", handlers.createCatalogEntry);
  app.get("/authz/v2/compliance/catalog/:id", handlers.getCatalogEntry);
  app.post("/authz/v2/compliance/catalog/:id/review", handlers.addGovernanceAction);

  app.get("/authz/v2/compliance/conflicts", handlers.listConflicts);
  app.post("/authz/v2/compliance/conflicts/detect", handlers.detectConflicts);
  app.post("/authz/v2/compliance/conflicts/:conflictId/resolve", handlers.resolveConflict);

  app.get("/authz/v2/compliance/impact", handlers.analyzeImpact);
}
