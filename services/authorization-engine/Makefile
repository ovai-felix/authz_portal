.PHONY: build test lint proto clean

MODULE := github.com/idme/authorization-platform/services/authorization-engine
BIN    := bin/authorization-engine

# ---------------------------------------------------------------------------
# Build
# ---------------------------------------------------------------------------

build:
	go build -o $(BIN) ./cmd/authorization-engine

# ---------------------------------------------------------------------------
# Test
# ---------------------------------------------------------------------------

test:
	go test -v -race -count=1 ./...

# ---------------------------------------------------------------------------
# Lint
# ---------------------------------------------------------------------------

lint:
	golangci-lint run ./...

# ---------------------------------------------------------------------------
# Proto code generation (requires buf or protoc + plugins)
# ---------------------------------------------------------------------------

PROTO_SRC := proto/authz/v1/authz.proto
PROTO_OUT := internal/pb

proto:
	@echo "Generating Go code from proto definitions..."
	protoc \
		--go_out=$(PROTO_OUT) --go_opt=paths=source_relative \
		--go-grpc_out=$(PROTO_OUT) --go-grpc_opt=paths=source_relative \
		-I proto \
		$(PROTO_SRC)
	@echo "Done. Replace hand-coded stubs in internal/pb/ with generated files."

# ---------------------------------------------------------------------------
# Clean
# ---------------------------------------------------------------------------

clean:
	rm -rf bin/
