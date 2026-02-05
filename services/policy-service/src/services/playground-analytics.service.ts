import { AuditEmitter } from "./audit-emitter";

type PlaygroundEventType =
  | "playground.session_created"
  | "playground.simulation_run"
  | "playground.template_loaded"
  | "playground.session_shared"
  | "playground.export_executed";

export class PlaygroundAnalyticsService {
  constructor(private auditEmitter: AuditEmitter) {}

  emit(
    tenantId: string,
    eventType: PlaygroundEventType,
    payload: Record<string, unknown>
  ): void {
    this.auditEmitter.emit({
      tenant_id: tenantId,
      entity_type: "playground",
      entity_id: "",
      event_type: eventType,
      payload,
    });
  }
}
