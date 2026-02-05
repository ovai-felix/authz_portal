package server

import (
	"context"
	"fmt"
	"log/slog"
	"net"

	"google.golang.org/grpc"

	"github.com/idme/authorization-platform/services/authorization-engine/internal/config"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/handler"
	"github.com/idme/authorization-platform/services/authorization-engine/internal/pb"
)

// Server wraps a gRPC server, its listener, and its registered service
// handlers.
type Server struct {
	cfg    config.Config
	logger *slog.Logger
	gs     *grpc.Server
}

// New creates a Server with the authorization and health service handlers
// registered on a gRPC server that uses the JSON codec (registered in the pb
// package init function).
func New(cfg config.Config, logger *slog.Logger, authz *handler.AuthzHandler, health *handler.HealthHandler) *Server {
	gs := grpc.NewServer(grpc.ForceServerCodec(pb.JSONCodec{}))

	pb.RegisterAuthorizationServiceServer(gs, authz)
	pb.RegisterHealthServiceServer(gs, health)

	return &Server{
		cfg:    cfg,
		logger: logger,
		gs:     gs,
	}
}

// Run starts the gRPC server on the configured address and blocks until the
// provided context is cancelled.  On cancellation a graceful stop is
// attempted within the configured shutdown timeout.
func (s *Server) Run(ctx context.Context) error {
	address := fmt.Sprintf("%s:%d", s.cfg.Host, s.cfg.Port)

	listener, err := net.Listen("tcp", address)
	if err != nil {
		return fmt.Errorf("listen: %w", err)
	}

	s.logger.Info("authorization engine listening", slog.String("address", address))

	// Start serving in the background.
	errCh := make(chan error, 1)
	go func() {
		if serveErr := s.gs.Serve(listener); serveErr != nil {
			errCh <- fmt.Errorf("grpc serve: %w", serveErr)
		}
		close(errCh)
	}()

	// Wait for context cancellation (SIGINT / SIGTERM).
	select {
	case <-ctx.Done():
		s.logger.Info("shutdown signal received, draining connections")
	case err := <-errCh:
		return err
	}

	// Graceful stop with a deadline.
	shutdownCtx, cancel := context.WithTimeout(context.Background(), s.cfg.ShutdownTimeout)
	defer cancel()

	stopped := make(chan struct{})
	go func() {
		s.gs.GracefulStop()
		close(stopped)
	}()

	select {
	case <-shutdownCtx.Done():
		s.logger.Warn("graceful shutdown timed out, forcing stop")
		s.gs.Stop()
	case <-stopped:
	}

	s.logger.Info("authorization engine shutdown complete")
	return nil
}
