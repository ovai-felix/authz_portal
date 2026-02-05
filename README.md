# ID.me Authorization Platform

A multi-tenant, enterprise-grade authorization platform that manages policies, roles, permissions, and audit trails. Supports both RBAC (Role-Based Access Control) and ABAC (Attribute-Based Access Control) with sub-15ms latency targets, immutable audit logging, and AI-powered policy generation.

## Architecture

```
                        ┌─────────────────────┐
                        │   Next.js Portal     │  :3000
                        │  (Self-Service UI)   │
                        └─────────┬───────────┘
                                  │
                        ┌─────────▼───────────┐
                        │   Kong API Gateway   │  :8000 (proxy) / :8001 (admin)
                        │  Rate Limit · CorrID │
                        └─────────┬───────────┘
                                  │
        ┌──────────┬──────────┬───┴────┬───────────┬──────────┬──────────┐
        ▼          ▼          ▼        ▼           ▼          ▼          ▼
   ┌─────────┐┌────────┐┌────────┐┌────────┐┌──────────┐┌─────────┐┌─────────┐
   │ Policy  ││  RBAC  ││ Audit  ││   AI   ││Compliance││Analytics││ AuthZ   │
   │ Service ││Service ││Service ││Service ││ Service  ││ Service ││ Engine  │
   │ :3001   ││ :3002  ││ :3003  ││ :3004  ││  :3005   ││  :3006  ││:50051/52│
   └────┬────┘└───┬────┘└───┬────┘└───┬────┘└────┬─────┘└────┬────┘└────┬────┘
        │         │         │         │          │           │          │
        └─────────┴─────────┴────┬────┴──────────┴───────────┴──────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
              ┌──────────┐┌──────────┐┌──────────┐
              │PostgreSQL││  Redis   ││ Redpanda │
              │  :5432   ││  :6379   ││  :9092   │
              └──────────┘└──────────┘└──────────┘
```

## Tech Stack

| Component | Technology |
|-----------|------------|
| **Policy, RBAC, Audit, Compliance, Analytics Services** | TypeScript · Fastify 4 · Node.js 20+ |
| **Authorization Engine** | Go 1.22 · gRPC + HTTP bridge |
| **AI Service** | Python 3.12 · FastAPI · Anthropic / OpenAI |
| **Portal** | Next.js 14 · React 18 · TailwindCSS · Radix UI |
| **Database** | PostgreSQL 15 with Row-Level Security |
| **Cache** | Redis 7 |
| **Event Streaming** | Redpanda (Kafka-compatible) |
| **API Gateway** | Kong 3.4 (declarative config) |
| **Monorepo** | npm workspaces |

## Project Structure

```
authz-platform/
├── services/
│   ├── policy-service/          # Policy lifecycle, versioning, simulation
│   ├── rbac-service/            # Roles, permissions, user assignments
│   ├── audit-service/           # Immutable audit ledger (hash-chain)
│   ├── ai-service/              # AI policy generation & optimization
│   ├── compliance-service/      # Compliance framework tracking
│   ├── analytics-service/       # Authorization decision metrics
│   └── authorization-engine/    # RBAC/ABAC evaluation engine (Go)
├── packages/
│   ├── common-middleware/       # Fastify plugins (auth, tenant context, logging)
│   ├── common-db/               # PostgreSQL connection pooling & RLS helpers
│   └── common-cache/            # Redis client abstractions
├── portal/                      # Next.js self-service UI
├── infra/
│   └── kong/                    # Kong declarative gateway config
├── scripts/
│   ├── migrate.sh               # Database migration runner
│   └── integration-test.sh      # Smoke tests
├── docker-compose.yml           # Full local development stack
└── package.json                 # Root workspace config
```

## Prerequisites

- **Node.js** >= 20
- **Go** >= 1.22 (for authorization engine)
- **Python** >= 3.12 (for AI service)
- **Docker** & **Docker Compose**

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Start infrastructure and services

```bash
docker-compose up --build -d
```

This starts PostgreSQL, Redis, Redpanda, Kong, runs database migrations automatically, and boots all services.

### 3. Verify services are healthy

```bash
# Check individual service health
curl http://localhost:8000/health

# Or run integration smoke tests
./scripts/integration-test.sh
```

### 4. Start the portal (optional)

```bash
npm run dev --workspace @idme/portal
```

The portal runs at `http://localhost:3000`. In local development, it uses stub authentication (no Auth0 required).

## API Routes

All services are proxied through Kong at `http://localhost:8000`:

| Route | Service | Description |
|-------|---------|-------------|
| `POST /authz/v2/policies` | policy-service | Create/manage policies |
| `POST /authz/v2/abac-policies` | policy-service | ABAC policy management |
| `POST /authz/v2/simulate` | policy-service | Policy simulation |
| `GET /authz/v2/roles` | rbac-service | List/manage roles |
| `PUT /authz/v2/roles/:id/permissions` | rbac-service | Assign permissions |
| `POST /authz/v2/roles/:id/assignments` | rbac-service | Assign roles to users |
| `GET /authz/v2/authorize` | rbac-service | Check authorization |
| `GET /authz/v2/audit/events` | audit-service | Query audit ledger |
| `POST /authz/v2/ai/generate` | ai-service | AI policy generation |
| `POST /authz/v2/ai/chat` | ai-service | Chat about policies |
| `GET /authz/v2/compliance` | compliance-service | Compliance tracking |
| `GET /authz/v2/analytics` | analytics-service | Authorization analytics |
| `POST /authz/v2/engine` | authorization-engine | Direct engine evaluation |

All services also expose a `/health` endpoint.

## Multi-Tenancy

The platform enforces tenant isolation at the database level using PostgreSQL Row-Level Security (RLS):

- Every request carries a tenant context set via middleware
- The database session variable `app.current_tenant` is set per connection
- RLS policies on all tenant-scoped tables automatically filter rows
- Unique constraints are scoped per tenant (e.g., `UNIQUE(tenant_id, email)`)

## Key Features

- **Policy Versioning** — Policies go through draft -> approved -> published lifecycle with full version history
- **Hash-Chain Audit Ledger** — Immutable audit events with cryptographic hash continuity for tamper detection
- **RBAC + ABAC** — Role-based and attribute-based access control evaluation in a high-performance Go engine
- **AI-Powered Policies** — Generate, optimize, and search policies using LLMs (Anthropic Claude, OpenAI)
- **Compliance Tracking** — Map policies to compliance frameworks
- **Time-Bound Assignments** — Role assignments can have expiration dates
- **Sub-15ms Authorization** — Go-based engine with Redis caching for fast policy evaluation

## Development

### Running a single service in dev mode

```bash
npm run dev --workspace @idme/policy-service
```

### Building

```bash
# TypeScript service
npm run build --workspace @idme/policy-service

# Authorization engine
cd services/authorization-engine && make build
```

### Testing

```bash
# Unit tests (TypeScript service)
npm run test --workspace @idme/policy-service

# Unit tests (Go engine)
cd services/authorization-engine && make test

# Integration smoke tests (requires docker-compose up)
./scripts/integration-test.sh

# Portal E2E tests
npm run test:e2e --workspace @idme/portal
```

### Linting

```bash
# TypeScript
npm run lint --workspace @idme/policy-service

# Go
cd services/authorization-engine && make lint
```

### Database Migrations

Migrations run automatically on `docker-compose up`. To run manually:

```bash
./scripts/migrate.sh
```

Migration files are located in each service's `migrations/` directory and executed in order: policy -> rbac -> audit -> compliance -> analytics.

## Environment Variables

### Common (all TypeScript services)

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Service listen port | Service-specific |
| `LOG_LEVEL` | Logging level | `info` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USER` | Database user | `authz` |
| `DB_PASSWORD` | Database password | — |
| `DB_NAME` | Database name | `authz_platform` |
| `DB_SSL` | Enable SSL | `false` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |

### AI Service

| Variable | Description | Default |
|----------|-------------|---------|
| `STUB_AI` | Use stub responses (no API keys needed) | `true` |
| `ANTHROPIC_API_KEY` | Anthropic API key | — |
| `OPENAI_API_KEY` | OpenAI API key | — |
| `OPENROUTER_API_KEY` | OpenRouter API key | — |

### Portal

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXTAUTH_URL` | NextAuth base URL | `http://localhost:3000` |
| `NEXTAUTH_SECRET` | NextAuth secret | — |
| `STUB_AUTH` | Use stub authentication | `true` |
| `API_BASE_URL` | Kong gateway URL | `http://localhost:8000` |

## OpenAPI Specs

OpenAPI 3.1 specifications are available per service:

- `services/policy-service/openapi/authz-v2.yaml`
- `services/rbac-service/openapi/authz-v2.yaml`
- `services/audit-service/openapi/authz-v2.yaml`
