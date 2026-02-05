"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestContextPlugin = void 0;
const fastify_plugin_1 = __importDefault(require("fastify-plugin"));
const crypto_1 = require("crypto");
const REQUEST_ID_HEADER = "x-request-id";
exports.requestContextPlugin = (0, fastify_plugin_1.default)(async function requestContext(app) {
    app.addHook("onRequest", async (request, _reply) => {
        const headerValue = request.headers[REQUEST_ID_HEADER];
        const requestId = typeof headerValue === "string" && headerValue.trim()
            ? headerValue.trim()
            : (0, crypto_1.randomUUID)();
        request.requestId = requestId;
        request.log = request.log.child({ requestId });
    });
    app.addHook("onSend", async (request, reply) => {
        if (request.requestId) {
            reply.header(REQUEST_ID_HEADER, request.requestId);
        }
    });
}, { name: "request-context", fastify: "4.x" });
