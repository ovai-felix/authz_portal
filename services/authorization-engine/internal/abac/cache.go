package abac

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

const abacCacheTTL = 30 * time.Second

// CachedABACStore wraps an ABACStore with a Redis look-aside cache.
type CachedABACStore struct {
	inner ABACStore
	rdb   *redis.Client
}

// NewCachedABACStore creates a cached ABAC store.
func NewCachedABACStore(inner ABACStore, rdb *redis.Client) *CachedABACStore {
	return &CachedABACStore{inner: inner, rdb: rdb}
}

func abacCacheKey(tenantID, resource string) string {
	return fmt.Sprintf("tenant:%s:abac:%s:policies", tenantID, resource)
}

// GetPolicies first checks Redis, falling through to the inner store on miss.
func (c *CachedABACStore) GetPolicies(ctx context.Context, tenantID, resource string) ([]ABACPolicy, error) {
	key := abacCacheKey(tenantID, resource)

	data, err := c.rdb.Get(ctx, key).Bytes()
	if err == nil {
		var policies []ABACPolicy
		if jsonErr := json.Unmarshal(data, &policies); jsonErr == nil {
			return policies, nil
		}
	} else if err != redis.Nil {
		_ = err // non-fatal
	}

	policies, err := c.inner.GetPolicies(ctx, tenantID, resource)
	if err != nil {
		return nil, fmt.Errorf("cached abac store: %w", err)
	}

	if encoded, jsonErr := json.Marshal(policies); jsonErr == nil {
		_ = c.rdb.Set(ctx, key, encoded, abacCacheTTL).Err()
	}

	return policies, nil
}
