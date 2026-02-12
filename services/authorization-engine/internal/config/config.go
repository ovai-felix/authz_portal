package config

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

type Config struct {
	Host            string
	Port            int
	LogLevel        string
	ShutdownTimeout time.Duration

	DBHost     string
	DBPort     int
	DBUser     string
	DBPassword string
	DBName     string

	RedisHost string
	RedisPort int

	HTTPPort int

	AuditServiceURL string
}

var allowedLogLevels = map[string]struct{}{
	"DEBUG": {},
	"INFO":  {},
	"WARN":  {},
	"ERROR": {},
}

func Load() (Config, error) {
	host := valueOrDefault("AUTHZ_ENGINE_HOST", "0.0.0.0")

	portValue := valueOrDefault("AUTHZ_ENGINE_PORT", "50051")
	port, err := strconv.Atoi(portValue)
	if err != nil {
		return Config{}, fmt.Errorf("invalid AUTHZ_ENGINE_PORT: %w", err)
	}
	if port < 0 || port > 65535 {
		return Config{}, fmt.Errorf("AUTHZ_ENGINE_PORT out of range: %d", port)
	}

	logLevel := valueOrDefault("AUTHZ_ENGINE_LOG_LEVEL", "INFO")
	if _, ok := allowedLogLevels[logLevel]; !ok {
		return Config{}, fmt.Errorf("unsupported AUTHZ_ENGINE_LOG_LEVEL: %s", logLevel)
	}

	shutdownTimeoutValue := valueOrDefault("AUTHZ_ENGINE_SHUTDOWN_TIMEOUT", "15s")
	shutdownTimeout, err := time.ParseDuration(shutdownTimeoutValue)
	if err != nil {
		return Config{}, fmt.Errorf("invalid AUTHZ_ENGINE_SHUTDOWN_TIMEOUT: %w", err)
	}

	dbHost := valueOrDefault("DB_HOST", "localhost")

	dbPortValue := valueOrDefault("DB_PORT", "5432")
	dbPort, err := strconv.Atoi(dbPortValue)
	if err != nil {
		return Config{}, fmt.Errorf("invalid DB_PORT: %w", err)
	}
	if dbPort < 0 || dbPort > 65535 {
		return Config{}, fmt.Errorf("DB_PORT out of range: %d", dbPort)
	}

	dbUser := valueOrDefault("DB_USER", "authz")
	dbPassword := valueOrDefault("DB_PASSWORD", "")
	dbName := valueOrDefault("DB_NAME", "authz")

	redisHost := valueOrDefault("REDIS_HOST", "localhost")

	redisPortValue := valueOrDefault("REDIS_PORT", "6379")
	redisPort, err := strconv.Atoi(redisPortValue)
	if err != nil {
		return Config{}, fmt.Errorf("invalid REDIS_PORT: %w", err)
	}
	if redisPort < 0 || redisPort > 65535 {
		return Config{}, fmt.Errorf("REDIS_PORT out of range: %d", redisPort)
	}

	httpPortValue := valueOrDefault("AUTHZ_ENGINE_HTTP_PORT", "50052")
	httpPort, err := strconv.Atoi(httpPortValue)
	if err != nil {
		return Config{}, fmt.Errorf("invalid AUTHZ_ENGINE_HTTP_PORT: %w", err)
	}
	if httpPort < 0 || httpPort > 65535 {
		return Config{}, fmt.Errorf("AUTHZ_ENGINE_HTTP_PORT out of range: %d", httpPort)
	}

	auditServiceURL := valueOrDefault("AUDIT_SERVICE_URL", "")

	return Config{
		Host:            host,
		Port:            port,
		LogLevel:        logLevel,
		ShutdownTimeout: shutdownTimeout,
		DBHost:          dbHost,
		DBPort:          dbPort,
		DBUser:          dbUser,
		DBPassword:      dbPassword,
		DBName:          dbName,
		RedisHost:       redisHost,
		RedisPort:       redisPort,
		HTTPPort:        httpPort,
		AuditServiceURL: auditServiceURL,
	}, nil
}

func valueOrDefault(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok && value != "" {
		return value
	}
	return fallback
}
