package config

import (
  "os"
  "testing"
)

func TestLoadDefaults(t *testing.T) {
  t.Setenv("AUTHZ_ENGINE_HOST", "")
  t.Setenv("AUTHZ_ENGINE_PORT", "")
  t.Setenv("AUTHZ_ENGINE_LOG_LEVEL", "")
  t.Setenv("AUTHZ_ENGINE_SHUTDOWN_TIMEOUT", "")

  cfg, err := Load()
  if err != nil {
    t.Fatalf("expected no error, got %v", err)
  }

  if cfg.Host != "0.0.0.0" {
    t.Fatalf("unexpected host %s", cfg.Host)
  }

  if cfg.Port != 50051 {
    t.Fatalf("unexpected port %d", cfg.Port)
  }

  if cfg.LogLevel != "INFO" {
    t.Fatalf("unexpected log level %s", cfg.LogLevel)
  }
}

func TestLoadRespectsEnvironment(t *testing.T) {
  t.Setenv("AUTHZ_ENGINE_HOST", "127.0.0.1")
  t.Setenv("AUTHZ_ENGINE_PORT", "6000")
  t.Setenv("AUTHZ_ENGINE_LOG_LEVEL", "DEBUG")
  t.Setenv("AUTHZ_ENGINE_SHUTDOWN_TIMEOUT", "30s")

  cfg, err := Load()
  if err != nil {
    t.Fatalf("expected no error, got %v", err)
  }

  if cfg.Host != "127.0.0.1" {
    t.Fatalf("unexpected host %s", cfg.Host)
  }

  if cfg.Port != 6000 {
    t.Fatalf("unexpected port %d", cfg.Port)
  }

  if cfg.LogLevel != "DEBUG" {
    t.Fatalf("unexpected log level %s", cfg.LogLevel)
  }
}

func TestLoadInvalidPort(t *testing.T) {
  t.Setenv("AUTHZ_ENGINE_PORT", "invalid")

  _, err := Load()
  if err == nil {
    t.Fatal("expected error for invalid port")
  }
}

func TestLoadUnsupportedLogLevel(t *testing.T) {
  t.Setenv("AUTHZ_ENGINE_LOG_LEVEL", "TRACE")

  _, err := Load()
  if err == nil {
    t.Fatal("expected error for unsupported log level")
  }
}

func TestLoadInvalidShutdownTimeout(t *testing.T) {
  t.Setenv("AUTHZ_ENGINE_SHUTDOWN_TIMEOUT", "notaduration")

  _, err := Load()
  if err == nil {
    t.Fatal("expected error for invalid shutdown timeout")
  }
}

func TestValueOrDefault(t *testing.T) {
  key := "AUTHZ_ENGINE_TEST_KEY"
  t.Setenv(key, "configured")
  if value := valueOrDefault(key, "fallback"); value != "configured" {
    t.Fatalf("expected configured, got %s", value)
  }

  if err := os.Unsetenv(key); err != nil {
    t.Fatalf("failed to unset env: %v", err)
  }

  if value := valueOrDefault(key, "fallback"); value != "fallback" {
    t.Fatalf("expected fallback, got %s", value)
  }
}