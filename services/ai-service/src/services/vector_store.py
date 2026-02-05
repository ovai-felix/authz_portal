from __future__ import annotations

import json
import logging
from abc import ABC, abstractmethod

import redis.asyncio as aioredis

logger = logging.getLogger(__name__)


class VectorStore(ABC):
    """Abstract vector store interface."""

    @abstractmethod
    async def upsert(self, items: list[dict]) -> int:
        """Upsert items with id, vector, metadata. Returns count."""
        ...

    @abstractmethod
    async def search(self, vector: list[float], top_k: int = 10, min_score: float = 0.5) -> list[dict]:
        """Search by vector similarity. Returns items with score."""
        ...

    @abstractmethod
    async def delete(self, ids: list[str]) -> int:
        ...


class InMemoryVectorStore(VectorStore):
    """In-memory vector store backed by Redis for persistence. For dev/testing."""

    KEY_PREFIX = "ai:vectors"

    def __init__(self, redis: aioredis.Redis, tenant_id: str) -> None:
        self.redis = redis
        self.tenant_id = tenant_id

    def _key(self) -> str:
        return f"{self.KEY_PREFIX}:{self.tenant_id}"

    async def upsert(self, items: list[dict]) -> int:
        key = self._key()
        pipe = self.redis.pipeline()
        for item in items:
            pipe.hset(key, item["id"], json.dumps({
                "vector": item["vector"],
                "metadata": item.get("metadata", {}),
            }))
        await pipe.execute()
        return len(items)

    async def search(self, vector: list[float], top_k: int = 10, min_score: float = 0.5) -> list[dict]:
        key = self._key()
        all_items = await self.redis.hgetall(key)

        scored = []
        for item_id, item_json in all_items.items():
            item = json.loads(item_json)
            score = self._cosine_similarity(vector, item["vector"])
            if score >= min_score:
                scored.append({
                    "id": item_id,
                    "score": score,
                    "metadata": item["metadata"],
                })

        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:top_k]

    async def delete(self, ids: list[str]) -> int:
        key = self._key()
        if not ids:
            return 0
        return await self.redis.hdel(key, *ids)

    @staticmethod
    def _cosine_similarity(a: list[float], b: list[float]) -> float:
        if len(a) != len(b):
            return 0.0
        dot = sum(x * y for x, y in zip(a, b))
        norm_a = sum(x * x for x in a) ** 0.5
        norm_b = sum(x * x for x in b) ** 0.5
        if norm_a == 0 or norm_b == 0:
            return 0.0
        return dot / (norm_a * norm_b)
