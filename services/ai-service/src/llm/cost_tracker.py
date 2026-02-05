from __future__ import annotations

import logging
from datetime import date

import redis.asyncio as aioredis

logger = logging.getLogger(__name__)


class CostTracker:
    """Redis-based cost tracking per tenant per day."""

    KEY_PREFIX = "ai:cost"

    def __init__(self, redis: aioredis.Redis) -> None:
        self.redis = redis

    def _key(self, tenant_id: str) -> str:
        today = date.today().isoformat()
        return f"{self.KEY_PREFIX}:{tenant_id}:{today}"

    async def record(self, tenant_id: str, cost_usd: float, input_tokens: int, output_tokens: int) -> None:
        key = self._key(tenant_id)
        pipe = self.redis.pipeline()
        pipe.incrbyfloat(key, cost_usd)
        pipe.hincrby(f"{key}:tokens", "input", input_tokens)
        pipe.hincrby(f"{key}:tokens", "output", output_tokens)
        pipe.expire(key, 86400 * 2)  # 2 day TTL
        pipe.expire(f"{key}:tokens", 86400 * 2)
        await pipe.execute()

    async def get_daily_spend(self, tenant_id: str) -> float:
        key = self._key(tenant_id)
        val = await self.redis.get(key)
        return float(val) if val else 0.0

    async def get_daily_tokens(self, tenant_id: str) -> dict[str, int]:
        key = f"{self._key(tenant_id)}:tokens"
        data = await self.redis.hgetall(key)
        return {
            "input": int(data.get("input", 0)),
            "output": int(data.get("output", 0)),
        }

    async def check_budget(self, tenant_id: str, max_daily_usd: float) -> bool:
        """Returns True if tenant is within budget."""
        spend = await self.get_daily_spend(tenant_id)
        return spend < max_daily_usd
