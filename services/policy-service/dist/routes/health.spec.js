"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const server_1 = require("../server");
const config_1 = require("../config");
const config = (0, config_1.loadConfig)({
    HOST: "127.0.0.1",
    PORT: "0",
    LOG_LEVEL: "silent",
    SERVICE_NAME: "policy-service"
});
describe("health route", () => {
    it("returns ok status", async () => {
        const app = await (0, server_1.buildServer)(config);
        const response = await app.inject({
            method: "GET",
            url: "/health"
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ status: "ok" });
    });
});
