from __future__ import annotations

import hashlib
import json
import logging

import redis.asyncio as aioredis

logger = logging.getLogger(__name__)

CACHE_TTL = 3600  # 1 hour


class PromptCache:
    """Redis-based prompt caching: SHA256(prompt+model) → cached response."""

    KEY_PREFIX = "ai:cache"

    def __init__(self, redis: aioredis.Redis) -> None:
        self.redis = redis

    def _cache_key(self, prompt: str, model: str) -> str:
        content = f"{model}:{prompt}"
        digest = hashlib.sha256(content.encode()).hexdigest()
        return f"{self.KEY_PREFIX}:{digest}"

    async def get(self, prompt: str, model: str) -> str | None:
        key = self._cache_key(prompt, model)
        cached = await self.redis.get(key)
        if cached:
            logger.debug("Cache hit for prompt (model=%s)", model)
        return cached

    async def set(self, prompt: str, model: str, response: str) -> None:
        key = self._cache_key(prompt, model)
        await self.redis.setex(key, CACHE_TTL, response)
