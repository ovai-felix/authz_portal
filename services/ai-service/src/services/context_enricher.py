from __future__ import annotations

import json
import logging

import httpx
import redis.asyncio as aioredis

from src.config import Settings

logger = logging.getLogger(__name__)

CONTEXT_CACHE_TTL = 300  # 5 minutes


class ContextEnricher:
    """Fetch existing policies/roles from backend services for LLM context."""

    def __init__(self, config: Settings, redis: aioredis.Redis) -> None:
        self.config = config
        self.redis = redis
        self._http = httpx.AsyncClient(timeout=10.0)

    async def get_tenant_context(self, tenant_id: str) -> str:
        """Fetch and format existing policies/roles as context string."""
        cache_key = f"ai:context:{tenant_id}"
        cached = await self.redis.get(cache_key)
        if cached:
            return cached

        context_parts = []

        # Fetch existing policies
        try:
            resp = await self._http.get(
                f"{self.config.POLICY_SERVICE_URL}/authz/v2/policies",
                headers={"x-authz-tenant-id": tenant_id},
                params={"size": "20"},
            )
            if resp.status_code == 200:
                data = resp.json()
                policies = data.get("data", [])
                if policies:
                    context_parts.append("Existing policies in this tenant:")
                    for p in policies[:10]:
                        context_parts.append(f"  - {p['name']} (type: {p['type']}, status: {p['status']})")
        except Exception as e:
            logger.warning("Failed to fetch policies for context: %s", e)

        # Fetch existing roles
        try:
            resp = await self._http.get(
                f"{self.config.RBAC_SERVICE_URL}/authz/v2/roles",
                headers={"x-authz-tenant-id": tenant_id},
                params={"size": "20"},
            )
            if resp.status_code == 200:
                data = resp.json()
                roles = data.get("data", [])
                if roles:
                    context_parts.append("Existing roles in this tenant:")
                    for r in roles[:10]:
                        desc = f" — {r['description']}" if r.get("description") else ""
                        context_parts.append(f"  - {r['name']}{desc}")
        except Exception as e:
            logger.warning("Failed to fetch roles for context: %s", e)

        context = "\n".join(context_parts) if context_parts else "No existing policies or roles found."
        await self.redis.setex(cache_key, CONTEXT_CACHE_TTL, context)
        return context

    async def get_policies_yaml(self, tenant_id: str, policy_ids: list[str]) -> list[dict]:
        """Fetch full policy details including YAML for given IDs."""
        policies = []
        for pid in policy_ids:
            try:
                resp = await self._http.get(
                    f"{self.config.POLICY_SERVICE_URL}/authz/v2/policies/{pid}",
                    headers={"x-authz-tenant-id": tenant_id},
                )
                if resp.status_code == 200:
                    policies.append(resp.json())
            except Exception as e:
                logger.warning("Failed to fetch policy %s: %s", pid, e)
        return policies
