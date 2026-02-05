from __future__ import annotations

from starlette.requests import Request


def get_user_identity(request: Request) -> dict:
    """Extract user identity from gateway headers."""
    return {
        "user_id": request.headers.get("x-authz-user-id", ""),
        "user_email": request.headers.get("x-authz-user-email", ""),
        "tenant_id": request.headers.get("x-authz-tenant-id", ""),
        "portal_roles": request.headers.get("x-authz-portal-roles", "").split(","),
    }
