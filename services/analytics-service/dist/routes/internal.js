"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerInternalRoutes = registerInternalRoutes;
const analytics_schemas_1 = require("../schemas/analytics.schemas");
async function registerInternalRoutes(app, opts) {
    app.post("/internal/analytics/events", async (request, reply) => {
        const body = analytics_schemas_1.IngestEventSchema.parse(request.body);
        // Process metrics (fire-and-forget-ish, but we await for data consistency)
        await opts.metricsAggregator.processEvent(body);
        // Run anomaly detection
        const anomalies = await opts.anomalyDetector.analyzeEvent(body);
        return reply.status(201).send({
            processed: true,
            anomalies_detected: anomalies.length,
        });
    });
}
