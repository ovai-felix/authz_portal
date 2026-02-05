from contextlib import asynccontextmanager
from typing import AsyncGenerator

import redis.asyncio as aioredis
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from src.config import load_settings
from src.middleware.error_handler import problem_detail_handler
from src.middleware.request_id import RequestIdMiddleware
from src.middleware.tenant import TenantMiddleware
from src.routers import chat, debug, embed, generate, health, optimize, search


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    config = load_settings()
    app.state.config = config

    # Redis connection
    redis_url = f"redis://{config.REDIS_HOST}:{config.REDIS_PORT}/{config.REDIS_DB}"
    if config.REDIS_PASSWORD:
        redis_url = f"redis://:{config.REDIS_PASSWORD}@{config.REDIS_HOST}:{config.REDIS_PORT}/{config.REDIS_DB}"
    app.state.redis = aioredis.from_url(redis_url, decode_responses=True)

    yield

    await app.state.redis.aclose()


app = FastAPI(
    title="AI Service",
    description="AI-powered policy generation, optimization, chat, and search",
    version="0.1.0",
    lifespan=lifespan,
)

# Middleware (order matters — outermost first)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestIdMiddleware)
app.add_middleware(TenantMiddleware)

# Error handlers
app.add_exception_handler(ValidationError, problem_detail_handler)
app.add_exception_handler(Exception, problem_detail_handler)

# Routers
app.include_router(health.router)
app.include_router(generate.router)
app.include_router(chat.router)
app.include_router(optimize.router)
app.include_router(search.router)
app.include_router(embed.router)
app.include_router(debug.router)
