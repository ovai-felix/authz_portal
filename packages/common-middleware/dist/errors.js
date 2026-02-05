"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandlerPlugin = exports.ProblemDetail = void 0;
exports.notFound = notFound;
exports.conflict = conflict;
exports.badRequest = badRequest;
exports.forbidden = forbidden;
const fastify_plugin_1 = __importDefault(require("fastify-plugin"));
const zod_1 = require("zod");
class ProblemDetail extends Error {
    type;
    title;
    status;
    detail;
    instance;
    extensions;
    constructor(init) {
        super(init.detail ?? init.title);
        this.type = init.type ?? "about:blank";
        this.title = init.title;
        this.status = init.status;
        this.detail = init.detail;
        this.instance = init.instance;
        const { type, title, status, detail, instance, ...extensions } = init;
        this.extensions = extensions;
    }
    toJSON() {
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
exports.ProblemDetail = ProblemDetail;
function notFound(detail, instance) {
    return new ProblemDetail({
        type: "https://httpstatuses.com/404",
        title: "Not Found",
        status: 404,
        detail,
        instance
    });
}
function conflict(detail, instance) {
    return new ProblemDetail({
        type: "https://httpstatuses.com/409",
        title: "Conflict",
        status: 409,
        detail,
        instance
    });
}
function badRequest(detail, errors, instance) {
    return new ProblemDetail({
        type: "https://httpstatuses.com/400",
        title: "Bad Request",
        status: 400,
        detail,
        instance,
        ...(errors !== undefined && { errors })
    });
}
function forbidden(detail, instance) {
    return new ProblemDetail({
        type: "https://httpstatuses.com/403",
        title: "Forbidden",
        status: 403,
        detail,
        instance
    });
}
function formatZodErrors(error) {
    return error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
        code: issue.code
    }));
}
exports.errorHandlerPlugin = (0, fastify_plugin_1.default)(async function errorHandler(app) {
    app.setErrorHandler((error, request, reply) => {
        if (error instanceof ProblemDetail) {
            return reply
                .status(error.status)
                .header("content-type", "application/problem+json")
                .send(error.toJSON());
        }
        if (error instanceof zod_1.ZodError) {
            const problem = badRequest("Validation failed", formatZodErrors(error));
            return reply
                .status(problem.status)
                .header("content-type", "application/problem+json")
                .send(problem.toJSON());
        }
        // Fastify native validation errors
        if (error.validation) {
            const problem = badRequest("Validation failed", error.validation);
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
    });
}, { name: "error-handler", fastify: "4.x" });
