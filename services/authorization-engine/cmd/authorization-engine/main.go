package main

import (
	"context"
	"fmt"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"github.com/idme/authorization-platform/services/authorization-engine/internal/abac"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/config"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/emitter"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/evaluator"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/handler"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/httpapi"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/server"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/shadow"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/store"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		slog.Error("failed to load configuration", slog.Any("error", err))
		os.Exit(1)
	}

	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	// -----------------------------------------------------------------------
	// Postgres connection pool
	// -----------------------------------------------------------------------
	dsn := fmt.Sprintf(
		"postgres://%s:%s@%s:%d/%s?sslmode=disable",
		cfg.DBUser, cfg.DBPassword, cfg.DBHost, cfg.DBPort, cfg.DBName,
	)

	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		logger.Error("failed to create postgres pool", slog.Any("error", err))
		os.Exit(1)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		logger.Error("failed to ping postgres", slog.Any("error", err))
		os.Exit(1)
	}
	logger.Info("connected to postgres", slog.String("host", cfg.DBHost), slog.Int("port", cfg.DBPort))

	// -----------------------------------------------------------------------
	// Redis client
	// -----------------------------------------------------------------------
	rdb := redis.NewClient(&redis.Options{
		Addr: fmt.Sprintf("%s:%d", cfg.RedisHost, cfg.RedisPort),
	})
	defer rdb.Close()

	if err := rdb.Ping(ctx).Err(); err != nil {
		logger.Error("failed to ping redis", slog.Any("error", err))
		os.Exit(1)
	}
	logger.Info("connected to redis", slog.String("host", cfg.RedisHost), slog.Int("port", cfg.RedisPort))

	// -----------------------------------------------------------------------
	// Build dependency graph
	// -----------------------------------------------------------------------

	// RBAC store + evaluator
	pgStore := store.NewPostgresStore(pool)
	cachedStore := store.NewCachedStore(pgStore, rdb)
	rbacEval := evaluator.New(cachedStore, logger)

	// ABAC store + evaluator
	abacPGStore := abac.NewPostgresABACStore(pool)
	abacCachedStore := abac.NewCachedABACStore(abacPGStore, rdb)
	abacEval := abac.NewABACEvaluator(abacCachedStore)

	// Hybrid evaluator (RBAC + ABAC)
	hybridEval := evaluator.NewHybridEvaluator(rbacEval, abacEval, logger)

	// Simulator
	simulator := evaluator.NewSimulator(hybridEval)

	// Decision emitter (async event emission to audit service)
	var decisionEmitter *emitter.DecisionEmitter
	if cfg.AuditServiceURL != "" {
		decisionEmitter = emitter.NewDecisionEmitter(cfg.AuditServiceURL, logger, 1024)
		defer decisionEmitter.Close()
		logger.Info("decision emitter enabled", slog.String("audit_url", cfg.AuditServiceURL))
	}

	// Shadow evaluator
	shadowEval := shadow.NewShadowEvaluator(hybridEval, decisionEmitter, logger)

	// gRPC handlers (existing)
	authzHandler := handler.NewAuthzHandler(rbacEval, logger, decisionEmitter)
	healthHandler := handler.NewHealthHandler()

	// gRPC server
	grpcSrv := server.New(cfg, logger, authzHandler, healthHandler)

	// HTTP API server
	httpHandler := httpapi.NewHandler(hybridEval, simulator, decisionEmitter, shadowEval)
	httpSrv := httpapi.NewServer(cfg.HTTPPort, httpHandler, logger)

	// -----------------------------------------------------------------------
	// Run both servers
	// -----------------------------------------------------------------------
	errCh := make(chan error, 2)

	go func() {
		if err := httpSrv.Start(ctx); err != nil {
			errCh <- fmt.Errorf("http server: %w", err)
		}
	}()

	go func() {
		if err := grpcSrv.Run(ctx); err != nil {
			errCh <- fmt.Errorf("grpc server: %w", err)
		}
	}()

	select {
	case err := <-errCh:
		logger.Error("authorization engine terminated with error", slog.Any("error", err))
		os.Exit(1)
	case <-ctx.Done():
		logger.Info("authorization engine shutdown complete")
	}
}
