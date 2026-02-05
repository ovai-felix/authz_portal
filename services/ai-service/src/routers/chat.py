import asyncio
import json
import logging

from fastapi import APIRouter, HTTPException, Request
from sse_starlette.sse import EventSourceResponse

from src.dependencies import ConfigDep, RedisDep, TenantDep, UserDep
from src.llm.client import LLMClient
from src.llm.prompts.chat_assistant import CHAT_SYSTEM
from src.models.chat import ChatMessage, ChatRequest, ChatSession
from src.services.audit_emitter import AuditEmitter
from src.services.chat_manager import ChatManager
from src.services.context_enricher import ContextEnricher

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/authz/v2/ai", tags=["chat"])


@router.post("/chat")
async def chat_stream(
    body: ChatRequest,
    tenant_id: TenantDep,
    user_id: UserDep,
    config: ConfigDep,
    redis: RedisDep,
):
    manager = ChatManager(redis)

    # Get or create session
    if body.session_id:
        session = await manager.get_session(body.session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Chat session not found")
        if session.tenant_id != tenant_id:
            raise HTTPException(status_code=403, detail="Session belongs to another tenant")
    else:
        session = await manager.create_session(tenant_id, user_id)

    # Add user message
    user_msg = ChatMessage(role="user", content=body.message)
    session = await manager.add_message(session.session_id, user_msg)

    # Build context
    enricher = ContextEnricher(config, redis)
    context = await enricher.get_tenant_context(tenant_id)
    system_prompt = CHAT_SYSTEM.render(existing_context=context)

    # Prepare messages for LLM
    messages = manager.get_messages_for_llm(session)

    llm = LLMClient(config)

    async def event_generator():
        # Send session info first
        yield {
            "event": "session",
            "data": json.dumps({"session_id": session.session_id}),
        }

        full_response = []
        try:
            async for chunk in llm.stream(
                system_prompt=system_prompt,
                user_prompt=body.message,
                messages=messages,
            ):
                full_response.append(chunk)
                yield {
                    "event": "token",
                    "data": json.dumps({"content": chunk}),
                }

            # Save assistant response
            assistant_content = "".join(full_response)
            assistant_msg = ChatMessage(role="assistant", content=assistant_content)
            await manager.add_message(session.session_id, assistant_msg)

            yield {
                "event": "done",
                "data": json.dumps({"session_id": session.session_id}),
            }

            # Audit (fire-and-forget)
            emitter = AuditEmitter(config)
            asyncio.create_task(
                emitter.emit(
                    tenant_id=tenant_id,
                    entity_type="ai_chat",
                    entity_id=session.session_id,
                    event_type="ai.chat_message",
                    payload={"message_count": len(session.messages) + 1},
                )
            )

        except Exception as e:
            logger.error("Chat stream error: %s", e)
            yield {
                "event": "error",
                "data": json.dumps({"error": str(e)}),
            }

    return EventSourceResponse(event_generator())


@router.get("/chat/sessions/{session_id}", response_model=ChatSession)
async def get_session(
    session_id: str,
    tenant_id: TenantDep,
    redis: RedisDep,
):
    manager = ChatManager(redis)
    session = await manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    if session.tenant_id != tenant_id:
        raise HTTPException(status_code=403, detail="Session belongs to another tenant")
    return session


@router.delete("/chat/sessions/{session_id}")
async def delete_session(
    session_id: str,
    tenant_id: TenantDep,
    redis: RedisDep,
):
    manager = ChatManager(redis)
    session = await manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    if session.tenant_id != tenant_id:
        raise HTTPException(status_code=403, detail="Session belongs to another tenant")
    await manager.delete_session(session_id)
    return {"status": "deleted", "session_id": session_id}
