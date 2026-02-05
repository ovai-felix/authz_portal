from __future__ import annotations

import logging

import httpx

from src.config import Settings

logger = logging.getLogger(__name__)


class AuditEmitter:
    """Fire-and-forget audit event emission to audit-service."""

    def __init__(self, config: Settings) -> None:
        self.config = config
        self._http = httpx.AsyncClient(timeout=5.0)

    async def emit(
        self,
        tenant_id: str,
        entity_type: str,
        entity_id: str,
        event_type: str,
        payload: dict,
    ) -> None:
        """Emit audit event — best effort, never raises."""
        try:
            await self._http.post(
                f"{self.config.AUDIT_SERVICE_URL}/authz/v2/audit",
                headers={
                    "x-authz-tenant-id": tenant_id,
                    "Content-Type": "application/json",
                },
                json={
                    "entity_type": entity_type,
                    "entity_id": entity_id,
                    "event_type": event_type,
                    "payload": payload,
                },
            )
        except Exception as e:
            logger.warning("Failed to emit audit event: %s", e)
