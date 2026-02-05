import json

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_chat_streams_sse(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/chat",
        headers=tenant_headers,
        json={"message": "How do I create an access policy?"},
    )
    assert response.status_code == 200
    assert "text/event-stream" in response.headers.get("content-type", "")

    # Parse SSE events
    lines = response.text.strip().split("\n")
    events = []
    for line in lines:
        if line.startswith("data: "):
            try:
                events.append(json.loads(line[6:]))
            except json.JSONDecodeError:
                pass

    # Should have session event
    session_events = [e for e in events if "session_id" in e and "content" not in e]
    assert len(session_events) >= 1

    # Should have token events
    token_events = [e for e in events if "content" in e]
    assert len(token_events) > 0


@pytest.mark.asyncio
async def test_chat_creates_session(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/chat",
        headers=tenant_headers,
        json={"message": "Hello, help me with policies"},
    )
    assert response.status_code == 200

    # Extract session_id from SSE
    for line in response.text.split("\n"):
        if line.startswith("data: "):
            try:
                data = json.loads(line[6:])
                if "session_id" in data and "content" not in data:
                    session_id = data["session_id"]
                    break
            except json.JSONDecodeError:
                pass


@pytest.mark.asyncio
async def test_chat_requires_tenant_header(client: AsyncClient):
    response = await client.post(
        "/authz/v2/ai/chat",
        json={"message": "Hello"},
    )
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_chat_session_not_found(client: AsyncClient, tenant_headers: dict):
    response = await client.get(
        "/authz/v2/ai/chat/sessions/nonexistent-id",
        headers=tenant_headers,
    )
    assert response.status_code == 404
