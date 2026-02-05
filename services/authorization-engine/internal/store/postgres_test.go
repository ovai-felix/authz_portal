package store

import (
	"testing"
)

func TestCacheKey(t *testing.T) {
	key := cacheKey("tenant-abc", "user-xyz")
	expected := "tenant:tenant-abc:user:user-xyz:perms"
	if key != expected {
		t.Fatalf("expected cache key %q, got %q", expected, key)
	}
}

func TestPermissionFields(t *testing.T) {
	p := Permission{Resource: "documents", Action: "read"}
	if p.Resource != "documents" {
		t.Fatalf("unexpected resource: %s", p.Resource)
	}
	if p.Action != "read" {
		t.Fatalf("unexpected action: %s", p.Action)
	}
}

// TestPolicyStoreInterface verifies that PostgresStore satisfies the
// PolicyStore interface at compile time.
func TestPolicyStoreInterface(t *testing.T) {
	var _ PolicyStore = (*PostgresStore)(nil)
}

// TestCachedStoreSatisfiesInterface verifies that CachedStore satisfies the
// PolicyStore interface at compile time.
func TestCachedStoreSatisfiesInterface(t *testing.T) {
	var _ PolicyStore = (*CachedStore)(nil)
}
