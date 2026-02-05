from fastapi import APIRouter, Request

router = APIRouter()


@router.get("/health")
async def health_check(request: Request):
    config = request.app.state.config
    redis_ok = False
    try:
        pong = await request.app.state.redis.ping()
        redis_ok = pong is True
    except Exception:
        pass

    return {
        "status": "ok" if redis_ok else "degraded",
        "service": "ai-service",
        "stub_mode": config.STUB_AI,
        "redis_connected": redis_ok,
        "provider": "openrouter" if config.OPENROUTER_API_KEY else (
            "anthropic" if config.ANTHROPIC_API_KEY else "stub"
        ),
    }
