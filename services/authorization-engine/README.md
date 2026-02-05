# Authorization Engine

The authorization engine is a Go microservice that evaluates RBAC access
decisions with sub-15 ms latency targets. In Phase 1, the service is scaffolded
with structured configuration loading, lifecycle management, and shutdown
semantics to support future gRPC handlers.

## Structure
- `cmd/authorization-engine`: Application entrypoint wiring configuration,
  logging, and signal handling.
- `internal/config`: Strongly typed configuration loader sourced from
  environment variables.
- `internal/server`: Service lifecycle implementation ready for gRPC server
  integration.
- `tests`: Standard Go tests colocated with packages.

## Local Development
1. Install Go 1.21 or newer.
2. Run tests with `go test ./...` (note that some sandboxed environments may
   restrict `go build` temporary directories; run locally if that occurs).
3. Build the binary with `go build ./cmd/authorization-engine`.

Future iterations will introduce gRPC service definitions, Redis/bigcache
clients, and performance benchmark harnesses, all aligning with the Phase 1 core
services execution plan.