import asyncio
import logging

from fastapi import APIRouter, Request

from src.dependencies import ConfigDep, RedisDep, TenantDep
from src.llm.cache import PromptCache
from src.llm.client import LLMClient
from src.llm.cost_tracker import CostTracker
from src.models.generation import GenerateRequest, GenerateResponse
from src.services.audit_emitter import AuditEmitter
from src.services.context_enricher import ContextEnricher
from src.services.policy_generator import PolicyGenerator

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/authz/v2/ai", tags=["generation"])


@router.post("/generate", response_model=GenerateResponse)
async def generate_policy(
    body: GenerateRequest,
    tenant_id: TenantDep,
    config: ConfigDep,
    redis: RedisDep,
):
    llm = LLMClient(config)
    enricher = ContextEnricher(config, redis)
    cache = PromptCache(redis)
    cost_tracker = CostTracker(redis)
    generator = PolicyGenerator(llm, enricher, cache, cost_tracker, config)

    result = await generator.generate(body, tenant_id)

    # Emit audit event (fire-and-forget)
    emitter = AuditEmitter(config)
    asyncio.create_task(
        emitter.emit(
            tenant_id=tenant_id,
            entity_type="ai_generation",
            entity_id="",
            event_type="ai.policy_generated",
            payload={
                "policy_type": body.policy_type,
                "confidence": result.confidence,
                "model": result.usage.model,
                "cost_usd": result.usage.estimated_cost_usd,
            },
        )
    )

    return result
