import { AuthzClient } from "./client";

type ExpressRequest = { headers: Record<string, string | string[] | undefined>; [k: string]: any };
type ExpressResponse = { status(code: number): ExpressResponse; json(body: any): void };
type ExpressNext = (err?: any) => void;

interface ExpressMiddlewareOptions {
  /** How to extract the subject ID from the request */
  getSubjectId: (req: ExpressRequest) => string | undefined;
  /** Resource to check */
  resource: string | ((req: ExpressRequest) => string);
  /** Action to check */
  action: string | ((req: ExpressRequest) => string);
  /** Additional context for the check */
  getContext?: (req: ExpressRequest) => Record<string, string>;
}

/**
 * Creates an Express middleware that enforces authorization.
 *
 * ```ts
 * import { AuthzClient, createExpressMiddleware } from "@idme/authz-sdk";
 *
 * const client = new AuthzClient({ apiUrl: "http://localhost:8000", tenantId: "..." });
 *
 * app.get("/documents/:id",
 *   createExpressMiddleware(client, {
 *     getSubjectId: (req) => req.user?.id,
 *     resource: "documents",
 *     action: "read",
 *   }),
 *   (req, res) => { res.json({ ok: true }); }
 * );
 * ```
 */
export function createExpressMiddleware(
  client: AuthzClient,
  opts: ExpressMiddlewareOptions
) {
  return async (req: ExpressRequest, res: ExpressResponse, next: ExpressNext) => {
    const subjectId = opts.getSubjectId(req);
    if (!subjectId) {
      res.status(401).json({ error: "Unauthorized: no subject ID" });
      return;
    }

    const resource = typeof opts.resource === "function" ? opts.resource(req) : opts.resource;
    const action = typeof opts.action === "function" ? opts.action(req) : opts.action;
    const context = opts.getContext?.(req) ?? {};

    try {
      const allowed = await client.can(subjectId, resource, action, context);
      if (!allowed) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
