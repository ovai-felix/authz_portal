# Services Monorepo

The `services/` directory contains the core authorization microservices that are being delivered during Phase 1.

## Current Layout
- `policy-service/`: Fastify-based TypeScript service providing policy lifecycle APIs.
- `rbac-service/`: Fastify-based TypeScript service managing roles, permissions, and assignments.
- `audit-service/`: Fastify-based TypeScript service exposing the immutable audit ledger API.
- `authorization-engine/`: Go service responsible for low-latency RBAC decision evaluation (gRPC-facing adapter to be implemented).

Each TypeScript service includes:
- `src/`: Application source code with configuration loading, HTTP server bootstrap, and health routes.
- `tests`: colocated Jest specs (currently focused on foundational health checks).
- `openapi/` (to be added): versioned OpenAPI 3.1 specifications per service.
- Local development scripts via `ts-node-dev`, TypeScript compiler configuration, and linting rules aligned across services.

The authorization engine is structured with:
- `cmd/authorization-engine/`: service entrypoint wiring configuration, logging, and lifecycle.
- `internal/config`: strongly-typed environment-driven configuration loader.
- `internal/server`: server lifecycle management, ready for future gRPC integration.

Shared functionality lives in the `packages/` workspace (`@idme/common-db`, `@idme/common-cache`) to provide reusable database and cache bootstrapping utilities for each service.

Upcoming additions will introduce protobuf/IDL definitions under `services/apis/` alongside integration, contract, and performance testing harnesses as described in the Phase 1 execution plan.