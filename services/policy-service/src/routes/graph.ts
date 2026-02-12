import { FastifyInstance } from "fastify";
import { GraphRepository } from "../repositories/graph.repository";
import { GraphEvaluator } from "../services/graph-evaluator.service";
import { createGraphHandlers } from "../handlers/graph.handler";

export async function registerGraphRoutes(
  app: FastifyInstance,
  opts: { graphRepo: GraphRepository; graphEvaluator: GraphEvaluator }
): Promise<void> {
  const handlers = createGraphHandlers(opts.graphRepo, opts.graphEvaluator);

  app.get("/authz/v2/graph/nodes", handlers.listNodes);
  app.post("/authz/v2/graph/nodes", handlers.createNode);
  app.get("/authz/v2/graph/nodes/:nodeId", handlers.getNode);
  app.delete("/authz/v2/graph/nodes/:nodeId", handlers.deleteNode);

  app.post("/authz/v2/graph/edges", handlers.createEdge);
  app.get("/authz/v2/graph/edges/:edgeId", handlers.getEdge);
  app.delete("/authz/v2/graph/edges/:edgeId", handlers.deleteEdge);

  app.post("/authz/v2/graph/query", handlers.queryGraph);
  app.post("/authz/v2/graph/check", handlers.checkGraph);
}
