import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { TestRunner, TestCase } from "../services/test-runner.service";
import { PolicyRepository } from "../repositories/policy.repository";
import { notFound, stripPrefix } from "@idme/common-middleware";

const TestSuiteSchema = z.object({
  definition_yaml: z.string().min(1),
  test_cases: z.array(z.object({
    name: z.string().min(1),
    subject_id: z.string().min(1),
    resource: z.string().min(1),
    action: z.string().min(1),
    expected: z.enum(["allow", "deny"]),
    context: z.record(z.string()).optional(),
  })),
});

const PolicyTestSchema = z.object({
  test_cases: z.array(z.object({
    name: z.string().min(1),
    subject_id: z.string().min(1),
    resource: z.string().min(1),
    action: z.string().min(1),
    expected: z.enum(["allow", "deny"]),
    context: z.record(z.string()).optional(),
  })),
});

export async function registerTestRoutes(
  app: FastifyInstance,
  opts: { testRunner: TestRunner; policyRepo: PolicyRepository }
): Promise<void> {
  const { testRunner, policyRepo } = opts;

  // Run tests against inline policy YAML
  app.post("/authz/v2/test", async (request: FastifyRequest, reply: FastifyReply) => {
    const body = TestSuiteSchema.parse(request.body);
    const result = await testRunner.runSuite(request.tenantId, body.definition_yaml, body.test_cases as TestCase[]);
    return reply.send(result);
  });

  // Run tests against an existing policy
  app.post("/authz/v2/policies/:policyId/test", async (request: FastifyRequest, reply: FastifyReply) => {
    const { policyId: rawId } = z.object({ policyId: z.string().min(1) }).parse(request.params);
    const policyId = rawId.startsWith("pol_") ? stripPrefix(rawId) : rawId;
    const body = PolicyTestSchema.parse(request.body);

    const policy = await policyRepo.findById(request.tenantId, policyId);
    if (!policy || !policy.current_version_detail) {
      throw notFound(`Policy '${rawId}' not found`);
    }

    const result = await testRunner.runSuite(
      request.tenantId,
      policy.current_version_detail.definition_yaml,
      body.test_cases as TestCase[]
    );
    return reply.send(result);
  });
}
