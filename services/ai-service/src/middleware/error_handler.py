import logging
import traceback

from fastapi import Request
from fastapi.responses import JSONResponse
from pydantic import ValidationError

logger = logging.getLogger(__name__)


async def problem_detail_handler(request: Request, exc: Exception) -> JSONResponse:
    """RFC 7807 ProblemDetail error responses (mirrors Node errorHandlerPlugin)."""

    if isinstance(exc, ValidationError):
        errors = [
            {"path": ".".join(str(p) for p in e["loc"]), "message": e["msg"], "code": e["type"]}
            for e in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={
                "type": "https://httpstatuses.com/422",
                "title": "Validation Error",
                "status": 422,
                "detail": "Request validation failed",
                "errors": errors,
            },
            media_type="application/problem+json",
        )

    logger.error("Unhandled exception: %s\n%s", exc, traceback.format_exc())
    return JSONResponse(
        status_code=500,
        content={
            "type": "https://httpstatuses.com/500",
            "title": "Internal Server Error",
            "status": 500,
            "detail": "An unexpected error occurred",
        },
        media_type="application/problem+json",
    )
