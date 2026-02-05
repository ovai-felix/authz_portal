"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlaygroundAnalyticsService = void 0;
class PlaygroundAnalyticsService {
    auditEmitter;
    constructor(auditEmitter) {
        this.auditEmitter = auditEmitter;
    }
    emit(tenantId, eventType, payload) {
        this.auditEmitter.emit({
            tenant_id: tenantId,
            entity_type: "playground",
            entity_id: "",
            event_type: eventType,
            payload,
        });
    }
}
exports.PlaygroundAnalyticsService = PlaygroundAnalyticsService;
