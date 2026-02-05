# RBAC Service

The RBAC service manages tenant roles, permissions, and user assignments for the
authorization platform. It exposes REST endpoints under `/authz/v2/roles` and
enforces tenant isolation via PostgreSQL RLS policies.

## Key Directories
- `src/`: Fastify application bootstrap and foundational routes.
- `openapi/`: REST contract for role management and assignments.
- `migrations/`: SQL migrations establishing RBAC tables and portal role seeds.

## Local Development
1. Install dependencies from the repository root `npm install`.
2. Start the dev server `npm run dev --workspace @idme/rbac-service`.
3. Execute tests `npm run test --workspace @idme/rbac-service`.

Migrations introduce the `portal_roles` seed data, role metadata, permission
maps, and the `user_roles` assignments table with strict RLS tenant boundaries.