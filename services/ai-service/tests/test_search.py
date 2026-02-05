import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_search_returns_results(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/search",
        headers=tenant_headers,
        json={"query": "developer access policy"},
    )
    assert response.status_code == 200
    data = response.json()

    assert "results" in data
    assert isinstance(data["results"], list)
    assert len(data["results"]) > 0

    result = data["results"][0]
    assert "policy_id" in result
    assert "policy_name" in result
    assert "policy_type" in result
    assert "score" in result
    assert "snippet" in result

    assert data["query"] == "developer access policy"
    assert data["total"] > 0


@pytest.mark.asyncio
async def test_search_min_score_filter(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/search",
        headers=tenant_headers,
        json={"query": "developer access", "min_score": 0.9},
    )
    assert response.status_code == 200
    data = response.json()
    for result in data["results"]:
        assert result["score"] >= 0.9


@pytest.mark.asyncio
async def test_search_requires_tenant(client: AsyncClient):
    response = await client.post(
        "/authz/v2/ai/search",
        json={"query": "test query"},
    )
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_search_validates_query_length(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/search",
        headers=tenant_headers,
        json={"query": "a"},
    )
    assert response.status_code == 422
