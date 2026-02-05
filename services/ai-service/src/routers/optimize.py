import logging

from fastapi import APIRouter

from src.dependencies import ConfigDep, RedisDep, TenantDep
from src.llm.client import LLMClient
from src.llm.cost_tracker import CostTracker
from src.models.optimization import OptimizationReport, OptimizeRequest
from src.services.context_enricher import ContextEnricher
from src.services.policy_optimizer import PolicyOptimizer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/authz/v2/ai", tags=["optimization"])


@router.post("/optimize", response_model=OptimizationReport)
async def optimize_policies(
    body: OptimizeRequest,
    tenant_id: TenantDep,
    config: ConfigDep,
    redis: RedisDep,
):
    llm = LLMClient(config)
    enricher = ContextEnricher(config, redis)
    cost_tracker = CostTracker(redis)
    optimizer = PolicyOptimizer(llm, enricher, cost_tracker, config)

    return await optimizer.optimize(body, tenant_id)
