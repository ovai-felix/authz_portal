from __future__ import annotations

import logging
from typing import AsyncIterator

import httpx

from src.config import Settings
from src.llm.models import (
    ANTHROPIC_MODELS,
    OPENROUTER_MODELS,
    ModelTier,
    TaskType,
    estimate_cost,
    select_model,
)
from src.llm.stubs.responses import get_stub_response, get_stub_stream_chunks
from src.models.common import TokenUsage

logger = logging.getLogger(__name__)

OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"


class LLMClient:
    """Unified LLM client supporting OpenRouter, direct Anthropic, and stub mode."""

    def __init__(self, config: Settings) -> None:
        self.config = config
        self.stub_mode = config.STUB_AI
        self._http_client: httpx.AsyncClient | None = None

    @property
    def http_client(self) -> httpx.AsyncClient:
        if self._http_client is None or self._http_client.is_closed:
            self._http_client = httpx.AsyncClient(timeout=httpx.Timeout(60.0))
        return self._http_client

    def _get_provider(self) -> str:
        """Determine which provider to use based on available keys."""
        if self.config.OPENROUTER_API_KEY:
            return "openrouter"
        if self.config.ANTHROPIC_API_KEY:
            return "anthropic"
        return "stub"

    def _resolve_model(self, tier: ModelTier) -> tuple[str, str]:
        """Returns (model_id, provider) for the given tier."""
        provider = self._get_provider()
        if provider == "openrouter":
            return OPENROUTER_MODELS[tier], "openrouter"
        if provider == "anthropic":
            return ANTHROPIC_MODELS[tier], "anthropic"
        return f"stub-{tier.value}", "stub"

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        task_type: TaskType = TaskType.GENERATION,
        tier: ModelTier | None = None,
        max_tokens: int = 4096,
    ) -> tuple[str, TokenUsage]:
        """Non-streaming generation. Returns (content, usage)."""
        tier = tier or select_model(task_type)

        if self.stub_mode:
            content = get_stub_response(task_type)
            usage = TokenUsage(
                input_tokens=len(system_prompt + user_prompt) // 4,
                output_tokens=len(content) // 4,
                total_tokens=(len(system_prompt + user_prompt) + len(content)) // 4,
                estimated_cost_usd=0.0,
                model=f"stub-{tier.value}",
                cached=False,
            )
            return content, usage

        model_id, provider = self._resolve_model(tier)

        if provider == "openrouter":
            return await self._openrouter_generate(model_id, system_prompt, user_prompt, max_tokens, tier)
        elif provider == "anthropic":
            return await self._anthropic_generate(model_id, system_prompt, user_prompt, max_tokens, tier)
        else:
            content = get_stub_response(task_type)
            usage = TokenUsage(model=f"stub-{tier.value}")
            return content, usage

    async def stream(
        self,
        system_prompt: str,
        user_prompt: str,
        messages: list[dict] | None = None,
        task_type: TaskType = TaskType.CHAT,
        tier: ModelTier | None = None,
        max_tokens: int = 4096,
    ) -> AsyncIterator[str]:
        """Streaming generation via SSE. Yields text chunks."""
        tier = tier or select_model(task_type)

        if self.stub_mode:
            for chunk in get_stub_stream_chunks(task_type):
                yield chunk
            return

        model_id, provider = self._resolve_model(tier)

        if provider == "openrouter":
            async for chunk in self._openrouter_stream(model_id, system_prompt, user_prompt, messages, max_tokens):
                yield chunk
        elif provider == "anthropic":
            async for chunk in self._anthropic_stream(model_id, system_prompt, user_prompt, messages, max_tokens):
                yield chunk

    async def _openrouter_generate(
        self, model_id: str, system_prompt: str, user_prompt: str, max_tokens: int, tier: ModelTier
    ) -> tuple[str, TokenUsage]:
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]
        response = await self.http_client.post(
            f"{OPENROUTER_BASE_URL}/chat/completions",
            headers={
                "Authorization": f"Bearer {self.config.OPENROUTER_API_KEY}",
                "Content-Type": "application/json",
                "HTTP-Referer": "https://authz-portal.idme.com",
                "X-Title": "ID.me AuthZ AI Service",
            },
            json={
                "model": model_id,
                "messages": messages,
                "max_tokens": max_tokens,
                "temperature": 0.3,
            },
        )
        response.raise_for_status()
        data = response.json()

        content = data["choices"][0]["message"]["content"]
        usage_data = data.get("usage", {})
        input_tokens = usage_data.get("prompt_tokens", 0)
        output_tokens = usage_data.get("completion_tokens", 0)

        usage = TokenUsage(
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            total_tokens=input_tokens + output_tokens,
            estimated_cost_usd=estimate_cost(tier, input_tokens, output_tokens),
            model=model_id,
            cached=False,
        )
        return content, usage

    async def _openrouter_stream(
        self,
        model_id: str,
        system_prompt: str,
        user_prompt: str,
        messages: list[dict] | None,
        max_tokens: int,
    ) -> AsyncIterator[str]:
        chat_messages = [{"role": "system", "content": system_prompt}]
        if messages:
            chat_messages.extend(messages)
        else:
            chat_messages.append({"role": "user", "content": user_prompt})

        async with self.http_client.stream(
            "POST",
            f"{OPENROUTER_BASE_URL}/chat/completions",
            headers={
                "Authorization": f"Bearer {self.config.OPENROUTER_API_KEY}",
                "Content-Type": "application/json",
                "HTTP-Referer": "https://authz-portal.idme.com",
                "X-Title": "ID.me AuthZ AI Service",
            },
            json={
                "model": model_id,
                "messages": chat_messages,
                "max_tokens": max_tokens,
                "temperature": 0.7,
                "stream": True,
            },
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line.startswith("data: "):
                    continue
                payload = line[6:]
                if payload == "[DONE]":
                    break
                import json
                try:
                    chunk = json.loads(payload)
                    delta = chunk.get("choices", [{}])[0].get("delta", {})
                    text = delta.get("content", "")
                    if text:
                        yield text
                except json.JSONDecodeError:
                    continue

    async def _anthropic_generate(
        self, model_id: str, system_prompt: str, user_prompt: str, max_tokens: int, tier: ModelTier
    ) -> tuple[str, TokenUsage]:
        response = await self.http_client.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": self.config.ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json={
                "model": model_id,
                "system": system_prompt,
                "messages": [{"role": "user", "content": user_prompt}],
                "max_tokens": max_tokens,
                "temperature": 0.3,
            },
        )
        response.raise_for_status()
        data = response.json()

        content = data["content"][0]["text"]
        usage_data = data.get("usage", {})
        input_tokens = usage_data.get("input_tokens", 0)
        output_tokens = usage_data.get("output_tokens", 0)

        usage = TokenUsage(
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            total_tokens=input_tokens + output_tokens,
            estimated_cost_usd=estimate_cost(tier, input_tokens, output_tokens),
            model=model_id,
            cached=False,
        )
        return content, usage

    async def _anthropic_stream(
        self,
        model_id: str,
        system_prompt: str,
        user_prompt: str,
        messages: list[dict] | None,
        max_tokens: int,
    ) -> AsyncIterator[str]:
        chat_messages = []
        if messages:
            for msg in messages:
                chat_messages.append({"role": msg["role"], "content": msg["content"]})
        else:
            chat_messages.append({"role": "user", "content": user_prompt})

        async with self.http_client.stream(
            "POST",
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": self.config.ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json={
                "model": model_id,
                "system": system_prompt,
                "messages": chat_messages,
                "max_tokens": max_tokens,
                "temperature": 0.7,
                "stream": True,
            },
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line.startswith("data: "):
                    continue
                import json
                try:
                    event = json.loads(line[6:])
                    if event.get("type") == "content_block_delta":
                        text = event.get("delta", {}).get("text", "")
                        if text:
                            yield text
                except json.JSONDecodeError:
                    continue

    async def close(self) -> None:
        if self._http_client and not self._http_client.is_closed:
            await self._http_client.aclose()
