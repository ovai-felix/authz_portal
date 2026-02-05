"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.tenantContextPlugin = void 0;
const fastify_plugin_1 = __importDefault(require("fastify-plugin"));
const errors_1 = require("./errors");
const TENANT_HEADER = "x-authz-tenant-id";
const SKIP_PATHS = ["/health"];
exports.tenantContextPlugin = (0, fastify_plugin_1.default)(async function tenantContext(app) {
    app.addHook("onRequest", async (request, reply) => {
        if (SKIP_PATHS.includes(request.url.split("?")[0])) {
            return;
        }
        const tenantId = request.headers[TENANT_HEADER];
        if (!tenantId || typeof tenantId !== "string" || tenantId.trim() === "") {
            const problem = (0, errors_1.badRequest)(`Missing required header: ${TENANT_HEADER}`);
            return reply
                .status(problem.status)
                .header("content-type", "application/problem+json")
                .send(problem.toJSON());
        }
        request.tenantId = tenantId.trim();
    });
}, { name: "tenant-context", fastify: "4.x", dependencies: ["error-handler"] });
