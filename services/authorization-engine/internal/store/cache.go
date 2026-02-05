package store

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

const cacheTTL = 60 * time.Second

// CachedStore wraps a PolicyStore with a Redis look-aside cache.  Permissions
// are cached per tenant+user pair for a fixed TTL (60 s).  On cache miss the
// underlying store is queried and the result is written back to Redis.
type CachedStore struct {
	inner PolicyStore
	rdb   *redis.Client
}

// NewCachedStore creates a CachedStore that reads through to inner on cache
// misses and stores results in the provided Redis client.
func NewCachedStore(inner PolicyStore, rdb *redis.Client) *CachedStore {
	return &CachedStore{inner: inner, rdb: rdb}
}

// cacheKey builds the Redis key used for a tenant/user permission set.
func cacheKey(tenantID, subjectID string) string {
	return fmt.Sprintf("tenant:%s:user:%s:perms", tenantID, subjectID)
}

// GetPermissions first checks Redis for a cached permission set.  If the key
// exists it is unmarshalled and returned.  Otherwise the underlying store is
// queried and the result is stored in Redis with a 60-second TTL.
func (c *CachedStore) GetPermissions(ctx context.Context, tenantID, subjectID string) ([]Permission, error) {
	key := cacheKey(tenantID, subjectID)

	// Attempt to read from cache.
	data, err := c.rdb.Get(ctx, key).Bytes()
	if err == nil {
		var perms []Permission
		if jsonErr := json.Unmarshal(data, &perms); jsonErr == nil {
			return perms, nil
		}
		// If unmarshal fails, fall through to the underlying store.
	} else if err != redis.Nil {
		// Log-worthy but non-fatal; fall through to the backing store.
		_ = err
	}

	// Cache miss – query the backing store.
	perms, err := c.inner.GetPermissions(ctx, tenantID, subjectID)
	if err != nil {
		return nil, fmt.Errorf("cached store: %w", err)
	}

	// Best-effort write-back to cache.
	if encoded, jsonErr := json.Marshal(perms); jsonErr == nil {
		_ = c.rdb.Set(ctx, key, encoded, cacheTTL).Err()
	}

	return perms, nil
}
