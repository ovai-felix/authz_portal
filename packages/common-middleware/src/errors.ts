import fp from "fastify-plugin";
import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";

export interface ProblemDetailInit {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  [key: string]: unknown;
}

export class ProblemDetail extends Error {
  public readonly type: string;
  public readonly title: string;
  public readonly status: number;
  public readonly detail?: string;
  public readonly instance?: string;
  public readonly extensions: Record<string, unknown>;

  constructor(init: ProblemDetailInit) {
    super(init.detail ?? init.title);
    this.type = init.type ?? "about:blank";
    this.title = init.title;
    this.status = init.status;
    this.detail = init.detail;
    this.instance = init.instance;

    const { type, title, status, detail, instance, ...extensions } = init;
    this.extensions = extensions;
  }

  toJSON(): Record<string, unknown> {
    return {
      type: this.type,
      title: this.title,
      status: this.status,
      ...(this.detail !== undefined && { detail: this.detail }),
      ...(this.instance !== undefined && { instance: this.instance }),
      ...this.extensions
    };
  }
}

export function notFound(detail: string, instance?: string): ProblemDetail {
  return new ProblemDetail({
    type: "https://httpstatuses.com/404",
    title: "Not Found",
    status: 404,
    detail,
    instance
  });
}

export function conflict(detail: string, instance?: string): ProblemDetail {
  return new ProblemDetail({
    type: "https://httpstatuses.com/409",
    title: "Conflict",
    status: 409,
    detail,
    instance
  });
}

export function badRequest(detail: string, errors?: unknown[], instance?: string): ProblemDetail {
  return new ProblemDetail({
    type: "https://httpstatuses.com/400",
    title: "Bad Request",
    status: 400,
    detail,
    instance,
    ...(errors !== undefined && { errors })
  });
}

export function forbidden(detail: string, instance?: string): ProblemDetail {
  return new ProblemDetail({
    type: "https://httpstatuses.com/403",
    title: "Forbidden",
    status: 403,
    detail,
    instance
  });
}

function formatZodErrors(error: ZodError): unknown[] {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
    code: issue.code
  }));
}

export const errorHandlerPlugin = fp(
  async function errorHandler(app: FastifyInstance) {
    app.setErrorHandler(
      (error: Error & { statusCode?: number; validation?: unknown }, request: FastifyRequest, reply: FastifyReply) => {
        if (error instanceof ProblemDetail) {
          return reply
            .status(error.status)
            .header("content-type", "application/problem+json")
            .send(error.toJSON());
        }

        if (error instanceof ZodError) {
          const problem = badRequest("Validation failed", formatZodErrors(error));
          return reply
            .status(problem.status)
            .header("content-type", "application/problem+json")
            .send(problem.toJSON());
        }

        // Fastify native validation errors
        if (error.validation) {
          const problem = badRequest("Validation failed", error.validation as unknown[]);
          return reply
            .status(problem.status)
            .header("content-type", "application/problem+json")
            .send(problem.toJSON());
        }

        const status = error.statusCode ?? 500;
        const problem = new ProblemDetail({
          type: status >= 500 ? "https://httpstatuses.com/500" : `https://httpstatuses.com/${status}`,
          title: status >= 500 ? "Internal Server Error" : error.message,
          status,
          detail: status >= 500 ? "An unexpected error occurred" : error.message
        });

        if (status >= 500) {
          request.log.error(error, "Unhandled error");
        }

        return reply
          .status(status)
          .header("content-type", "application/problem+json")
          .send(problem.toJSON());
      }
    );
  },
  { name: "error-handler", fastify: "4.x" }
);
