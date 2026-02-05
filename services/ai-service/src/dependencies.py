from __future__ import annotations

from typing import Annotated, AsyncGenerator

import redis.asyncio as aioredis
from fastapi import Depends, Header, HTTPException, Request

from src.config import Settings


def get_config(request: Request) -> Settings:
    return request.app.state.config


def get_tenant_id(
    x_authz_tenant_id: Annotated[str | None, Header()] = None,
) -> str:
    if not x_authz_tenant_id:
        raise HTTPException(
            status_code=400,
            detail="Missing required header: x-authz-tenant-id",
        )
    return x_authz_tenant_id


def get_user_id(
    x_authz_user_id: Annotated[str | None, Header()] = None,
) -> str:
    if not x_authz_user_id:
        raise HTTPException(
            status_code=400,
            detail="Missing required header: x-authz-user-id",
        )
    return x_authz_user_id


async def get_redis(request: Request) -> aioredis.Redis:
    return request.app.state.redis


ConfigDep = Annotated[Settings, Depends(get_config)]
TenantDep = Annotated[str, Depends(get_tenant_id)]
UserDep = Annotated[str, Depends(get_user_id)]
RedisDep = Annotated[aioredis.Redis, Depends(get_redis)]
