# Audit Service

The audit service provides immutable audit ledger capabilities and surfaces the
`/authz/v2/audit/events` query API. Events are persisted in PostgreSQL with
hash-chain continuity and will be replicated to Snowflake in later phases.

## Key Directories
- `src/`: Fastify bootstrap and core scaffolding (health endpoints).
- `openapi/`: Contract for querying audit events.
- `migrations/`: SQL migrations for the append-only audit ledger table.

## Local Development
1. Install workspace dependencies via the repository root (`npm install`).
2. Run the development server using `npm run dev --workspace @idme/audit-service`.
3. Execute tests with `npm run test --workspace @idme/audit-service`.

The initial migration sets up the `authz.audit_events` table, supporting indexes,
and tenant-aware RLS policies aligned with the broader platform data model.