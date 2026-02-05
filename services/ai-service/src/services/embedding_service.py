from __future__ import annotations

import logging
import random

import httpx

from src.config import Settings

logger = logging.getLogger(__name__)

EMBEDDING_DIM = 3072  # text-embedding-3-large dimension


class EmbeddingService:
    """OpenAI text-embedding-3-large integration. Stub returns random vectors."""

    def __init__(self, config: Settings) -> None:
        self.config = config
        self.stub_mode = config.STUB_AI
        self._http = httpx.AsyncClient(timeout=30.0)

    async def embed(self, texts: list[str]) -> list[list[float]]:
        if self.stub_mode or not self.config.OPENAI_API_KEY:
            return [self._random_vector() for _ in texts]

        response = await self._http.post(
            "https://api.openai.com/v1/embeddings",
            headers={
                "Authorization": f"Bearer {self.config.OPENAI_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": "text-embedding-3-large",
                "input": texts,
            },
        )
        response.raise_for_status()
        data = response.json()
        return [item["embedding"] for item in data["data"]]

    async def embed_single(self, text: str) -> list[float]:
        results = await self.embed([text])
        return results[0]

    def _random_vector(self) -> list[float]:
        """Generate a normalized random vector for stub mode."""
        vec = [random.gauss(0, 1) for _ in range(EMBEDDING_DIM)]
        norm = sum(x * x for x in vec) ** 0.5
        return [x / norm for x in vec]
