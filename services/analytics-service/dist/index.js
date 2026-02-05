"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = require("./config");
const server_1 = require("./server");
async function main() {
    const config = (0, config_1.loadConfig)();
    const app = await (0, server_1.buildServer)(config);
    await app.listen({ host: config.HOST, port: config.PORT });
}
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
