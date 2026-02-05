import pytest
from httpx import AsyncClient


SAMPLE_YAML = """
version: "1.0"
type: access
description: Test policy
rules:
  - effect: allow
    subjects:
      - role:developer
    resources:
      - projects/*
    actions:
      - read
""".strip()


@pytest.mark.asyncio
async def test_optimize_returns_report(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/optimize",
        headers=tenant_headers,
        json={"policies_yaml": [SAMPLE_YAML]},
    )
    assert response.status_code == 200
    data = response.json()

    assert "risk_score" in data
    assert 0 <= data["risk_score"] <= 100

    assert "redundancies" in data
    assert isinstance(data["redundancies"], list)

    assert "conflicts" in data
    assert isinstance(data["conflicts"], list)

    assert "suggestions" in data
    assert isinstance(data["suggestions"], list)

    assert "usage" in data


@pytest.mark.asyncio
async def test_optimize_empty_input(client: AsyncClient, tenant_headers: dict):
    response = await client.post(
        "/authz/v2/ai/optimize",
        headers=tenant_headers,
        json={},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_score"] == 0


@pytest.mark.asyncio
async def test_optimize_requires_tenant(client: AsyncClient):
    response = await client.post(
        "/authz/v2/ai/optimize",
        json={"policies_yaml": [SAMPLE_YAML]},
    )
    assert response.status_code == 400
