from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

SKIP_PATHS = {"/health", "/docs", "/openapi.json"}


class TenantMiddleware(BaseHTTPMiddleware):
    """Validate x-authz-tenant-id header on all requests (mirrors Node tenantContextPlugin)."""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        if request.url.path in SKIP_PATHS:
            return await call_next(request)

        tenant_id = request.headers.get("x-authz-tenant-id")
        if not tenant_id:
            return JSONResponse(
                status_code=400,
                content={
                    "type": "https://httpstatuses.com/400",
                    "title": "Bad Request",
                    "status": 400,
                    "detail": "Missing required header: x-authz-tenant-id",
                },
                media_type="application/problem+json",
            )

        request.state.tenant_id = tenant_id
        return await call_next(request)
