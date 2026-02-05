"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditEmitter = void 0;
class AuditEmitter {
    auditServiceUrl;
    constructor(auditServiceUrl) {
        this.auditServiceUrl = auditServiceUrl;
    }
    async emit(event) {
        try {
            const response = await fetch(`${this.auditServiceUrl}/internal/audit/events`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(event),
                signal: AbortSignal.timeout(5000)
            });
            if (!response.ok) {
                console.error(`Audit emission failed: ${response.status} ${response.statusText}`);
            }
        }
        catch (error) {
            // Fire-and-forget: log but don't throw
            console.error("Audit emission error:", error);
        }
    }
}
exports.AuditEmitter = AuditEmitter;
