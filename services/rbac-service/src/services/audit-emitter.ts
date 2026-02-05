export interface AuditEvent {
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  event_type: string;
  payload: Record<string, unknown>;
}

export class AuditEmitter {
  constructor(private auditServiceUrl: string) {}

  async emit(event: AuditEvent): Promise<void> {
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
    } catch (error) {
      // Fire-and-forget: log but don't throw
      console.error("Audit emission error:", error);
    }
  }
}
