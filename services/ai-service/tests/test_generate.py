import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_generate_returns_yaml(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/generate",
        headers=tenant_headers,
        json={
            "description": "Allow developers to read project resources during business hours",
            "policy_type": "access",
        },
    )
    assert response.status_code == 200
    data = response.json()

    assert "definition_yaml" in data
    assert len(data["definition_yaml"]) > 0
    assert "version" in data["definition_yaml"]

    assert "confidence" in data
    assert 0.0 <= data["confidence"] <= 1.0

    assert "explanation" in data
    assert len(data["explanation"]) > 0

    assert "usage" in data
    assert data["usage"]["model"].startswith("stub-")


@pytest.mark.asyncio
async def test_generate_includes_cost_metadata(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/generate",
        headers=tenant_headers,
        json={
            "description": "Create a constraint policy that limits API calls to 1000 per hour",
            "policy_type": "constraint",
        },
    )
    assert response.status_code == 200
    usage = response.json()["usage"]
    assert "input_tokens" in usage
    assert "output_tokens" in usage
    assert "total_tokens" in usage
    assert "estimated_cost_usd" in usage


@pytest.mark.asyncio
async def test_generate_requires_tenant_header(client: AsyncClient):
    response = await client.post(
        "/authz/v2/ai/generate",
        json={
            "description": "Allow admin access to all resources",
            "policy_type": "access",
        },
    )
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_generate_validates_description_length(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/generate",
        headers=tenant_headers,
        json={
            "description": "short",
            "policy_type": "access",
        },
    )
    assert response.status_code == 422
