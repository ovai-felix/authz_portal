"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const errors_1 = require("./errors");
const zod_1 = require("zod");
describe("ProblemDetail", () => {
    it("creates an instance with required fields", () => {
        const problem = new errors_1.ProblemDetail({ title: "Not Found", status: 404 });
        expect(problem.title).toBe("Not Found");
        expect(problem.status).toBe(404);
        expect(problem.type).toBe("about:blank");
        expect(problem.message).toBe("Not Found");
    });
    it("serializes to JSON with extensions", () => {
        const problem = new errors_1.ProblemDetail({
            title: "Bad Request",
            status: 400,
            detail: "Invalid input",
            errors: [{ path: "name", message: "required" }]
        });
        const json = problem.toJSON();
        expect(json.type).toBe("about:blank");
        expect(json.title).toBe("Bad Request");
        expect(json.status).toBe(400);
        expect(json.detail).toBe("Invalid input");
        expect(json.errors).toEqual([{ path: "name", message: "required" }]);
    });
    it("omits undefined detail and instance", () => {
        const problem = new errors_1.ProblemDetail({ title: "Test", status: 500 });
        const json = problem.toJSON();
        expect(json).not.toHaveProperty("detail");
        expect(json).not.toHaveProperty("instance");
    });
});
describe("factory functions", () => {
    it("notFound", () => {
        const p = (0, errors_1.notFound)("Resource not found", "/policies/123");
        expect(p.status).toBe(404);
        expect(p.detail).toBe("Resource not found");
        expect(p.instance).toBe("/policies/123");
    });
    it("conflict", () => {
        const p = (0, errors_1.conflict)("Already exists");
        expect(p.status).toBe(409);
        expect(p.detail).toBe("Already exists");
    });
    it("badRequest with errors", () => {
        const errs = [{ path: "name", message: "required" }];
        const p = (0, errors_1.badRequest)("Validation failed", errs);
        expect(p.status).toBe(400);
        expect(p.extensions.errors).toEqual(errs);
    });
    it("forbidden", () => {
        const p = (0, errors_1.forbidden)("Access denied");
        expect(p.status).toBe(403);
    });
});
describe("errorHandlerPlugin", () => {
    async function buildApp() {
        const app = (0, fastify_1.default)({ logger: false });
        await app.register(errors_1.errorHandlerPlugin);
        return app;
    }
    it("handles ProblemDetail errors", async () => {
        const app = await buildApp();
        app.get("/test", async () => {
            throw (0, errors_1.notFound)("Not found");
        });
        const res = await app.inject({ method: "GET", url: "/test" });
        expect(res.statusCode).toBe(404);
        expect(res.headers["content-type"]).toContain("application/problem+json");
        const body = JSON.parse(res.body);
        expect(body.title).toBe("Not Found");
    });
    it("handles ZodError", async () => {
        const app = await buildApp();
        app.get("/test", async () => {
            throw new zod_1.ZodError([
                { code: zod_1.ZodIssueCode.invalid_type, expected: "string", received: "number", path: ["name"], message: "Expected string" }
            ]);
        });
        const res = await app.inject({ method: "GET", url: "/test" });
        expect(res.statusCode).toBe(400);
        const body = JSON.parse(res.body);
        expect(body.title).toBe("Bad Request");
        expect(body.errors).toHaveLength(1);
        expect(body.errors[0].path).toBe("name");
    });
    it("handles unknown errors as 500", async () => {
        const app = await buildApp();
        app.get("/test", async () => {
            throw new Error("Something broke");
        });
        const res = await app.inject({ method: "GET", url: "/test" });
        expect(res.statusCode).toBe(500);
        const body = JSON.parse(res.body);
        expect(body.title).toBe("Internal Server Error");
    });
});
