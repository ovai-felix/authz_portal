# Policy Service

The policy service delivers the policy lifecycle APIs for `/authz/v2`. It is a
Fastify-based TypeScript application that exposes policy CRUD, versioning, and
publishing workflows.

## Key Directories
- `src/`: Application bootstrap and route registration (currently focused on
  service scaffolding and health checks).
- `openapi/`: OpenAPI 3.1 specification describing the public contract.
- `migrations/`: PostgreSQL migrations for policy and workflow tables.

## Local Development
1. Install dependencies from the repository root using `npm install` (PNPM/Yarn
   workspaces are also supported).
2. Start the development server with `npm run dev --workspace @idme/policy-service`.
3. Run tests with `npm run test --workspace @idme/policy-service`.

Database migrations are authored using plain SQL and are compatible with
`dbmate` or `sqitch`. The initial migration establishes schemas, policy tables,
and tenant-aware RLS policies in the `authz` schema.