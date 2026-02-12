import { FastifyRequest, FastifyReply } from "fastify";
import { GraphRepository } from "../repositories/graph.repository";
import { GraphEvaluator } from "../services/graph-evaluator.service";
import {
  CreateNodeSchema,
  CreateEdgeSchema,
  GraphQuerySchema,
  GraphCheckSchema,
  NodeIdParamSchema,
  EdgeIdParamSchema,
  ListNodesQuerySchema,
} from "../schemas/graph.schemas";
import { notFound, toPublicId, parsePaginationParams } from "@idme/common-middleware";

export function createGraphHandlers(repo: GraphRepository, evaluator: GraphEvaluator) {
  return {
    async listNodes(request: FastifyRequest, reply: FastifyReply) {
      const query = ListNodesQuerySchema.parse(request.query);
      const { cursor, size } = parsePaginationParams({ cursor: query.cursor, size: query.size });
      const result = await repo.listNodes(request.tenantId, { ...query, cursor, size });

      return reply.send({
        data: result.data.map((n) => ({
          id: n.id,
          node_type: n.node_type,
          name: n.name,
          urn: n.urn,
          attributes: n.attributes,
          created_at: n.created_at,
        })),
        pagination: { next_cursor: result.next_cursor, has_more: result.has_more, size: result.data.length },
      });
    },

    async createNode(request: FastifyRequest, reply: FastifyReply) {
      const body = CreateNodeSchema.parse(request.body);
      const node = await repo.createNode(request.tenantId, body);
      return reply.status(201).send({
        id: node.id,
        node_type: node.node_type,
        name: node.name,
        urn: node.urn,
        attributes: node.attributes,
        created_at: node.created_at,
      });
    },

    async getNode(request: FastifyRequest, reply: FastifyReply) {
      const { nodeId } = NodeIdParamSchema.parse(request.params);
      const node = await repo.getNode(request.tenantId, nodeId);
      if (!node) throw notFound(`Node '${nodeId}' not found`);
      return reply.send(node);
    },

    async deleteNode(request: FastifyRequest, reply: FastifyReply) {
      const { nodeId } = NodeIdParamSchema.parse(request.params);
      const deleted = await repo.deleteNode(request.tenantId, nodeId);
      if (!deleted) throw notFound(`Node '${nodeId}' not found`);
      return reply.status(204).send();
    },

    async createEdge(request: FastifyRequest, reply: FastifyReply) {
      const body = CreateEdgeSchema.parse(request.body);
      const edge = await repo.createEdge(request.tenantId, body);
      return reply.status(201).send(edge);
    },

    async getEdge(request: FastifyRequest, reply: FastifyReply) {
      const { edgeId } = EdgeIdParamSchema.parse(request.params);
      const edge = await repo.getEdge(request.tenantId, edgeId);
      if (!edge) throw notFound(`Edge '${edgeId}' not found`);
      return reply.send(edge);
    },

    async deleteEdge(request: FastifyRequest, reply: FastifyReply) {
      const { edgeId } = EdgeIdParamSchema.parse(request.params);
      const deleted = await repo.deleteEdge(request.tenantId, edgeId);
      if (!deleted) throw notFound(`Edge '${edgeId}' not found`);
      return reply.status(204).send();
    },

    async queryGraph(request: FastifyRequest, reply: FastifyReply) {
      const body = GraphQuerySchema.parse(request.body);
      const subgraph = await repo.getSubgraph(request.tenantId, body);
      return reply.send(subgraph);
    },

    async checkGraph(request: FastifyRequest, reply: FastifyReply) {
      const body = GraphCheckSchema.parse(request.body);
      const result = await evaluator.check(request.tenantId, body.principal_id, body.resource_id, body.action);
      return reply.send(result);
    },
  };
}
