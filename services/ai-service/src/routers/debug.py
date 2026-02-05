import asyncio
import logging

from fastapi import APIRouter

from src.dependencies import ConfigDep, RedisDep, TenantDep
from src.llm.client import LLMClient
from src.models.debug import DebugRequest, DebugResponse
from src.services.audit_emitter import AuditEmitter
from src.services.debug_service import DebugService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/authz/v2/ai", tags=["debug"])


@router.post("/debug", response_model=DebugResponse)
async def debug_decision(
    body: DebugRequest,
    tenant_id: TenantDep,
    config: ConfigDep,
    redis: RedisDep,
):
    llm = LLMClient(config)
    service = DebugService(llm, config)

    result = await service.debug_decision(body)

    # Emit audit event (fire-and-forget)
    emitter = AuditEmitter(config)
    asyncio.create_task(
        emitter.emit(
            tenant_id=tenant_id,
            entity_type="ai_debug",
            entity_id="",
            event_type="ai.decision_debugged",
            payload={
                "scenario_name": body.scenario.name,
                "resource": body.scenario.resource,
                "action": body.scenario.action,
                "decision_allowed": body.decision.allowed,
            },
        )
    )

    return result
