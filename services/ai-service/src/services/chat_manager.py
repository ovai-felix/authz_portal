from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

import redis.asyncio as aioredis

from src.models.chat import ChatMessage, ChatSession

SESSION_TTL = 86400  # 24 hours
MAX_MESSAGES = 20


class ChatManager:
    """Redis session management for chat conversations."""

    KEY_PREFIX = "ai:chat"

    def __init__(self, redis: aioredis.Redis) -> None:
        self.redis = redis

    def _session_key(self, session_id: str) -> str:
        return f"{self.KEY_PREFIX}:{session_id}"

    async def create_session(self, tenant_id: str, user_id: str) -> ChatSession:
        session_id = str(uuid.uuid4())
        session = ChatSession(
            session_id=session_id,
            tenant_id=tenant_id,
            user_id=user_id,
            messages=[],
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        key = self._session_key(session_id)
        await self.redis.setex(key, SESSION_TTL, session.model_dump_json())
        return session

    async def get_session(self, session_id: str) -> ChatSession | None:
        key = self._session_key(session_id)
        data = await self.redis.get(key)
        if not data:
            return None
        return ChatSession.model_validate_json(data)

    async def add_message(self, session_id: str, message: ChatMessage) -> ChatSession | None:
        session = await self.get_session(session_id)
        if not session:
            return None

        session.messages.append(message)

        # Keep sliding window of messages
        if len(session.messages) > MAX_MESSAGES:
            session.messages = session.messages[-MAX_MESSAGES:]

        key = self._session_key(session_id)
        await self.redis.setex(key, SESSION_TTL, session.model_dump_json())
        return session

    async def delete_session(self, session_id: str) -> bool:
        key = self._session_key(session_id)
        result = await self.redis.delete(key)
        return result > 0

    def get_messages_for_llm(self, session: ChatSession) -> list[dict]:
        """Convert session messages to LLM-compatible format."""
        return [{"role": m.role, "content": m.content} for m in session.messages]
