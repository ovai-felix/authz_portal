package store

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Permission represents a single permission row that a user holds within a
// tenant scope, resolved through the user_roles -> role_permissions ->
// permissions join chain in the authz schema.
type Permission struct {
	Resource string
	Action   string
}

// PolicyStore abstracts read access to the authorization policy data so that
// implementations can be swapped (e.g. for caching or testing).
type PolicyStore interface {
	// GetPermissions returns the full set of permissions granted to a user
	// within the given tenant.
	GetPermissions(ctx context.Context, tenantID, subjectID string) ([]Permission, error)
}

// ---------------------------------------------------------------------------
// PostgresStore
// ---------------------------------------------------------------------------

// PostgresStore queries the Postgres authz schema to resolve a user's
// effective permissions.
type PostgresStore struct {
	pool *pgxpool.Pool
}

// NewPostgresStore creates a new PostgresStore backed by the provided pgx
// connection pool.
func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

// permissionsQuery joins authz.user_roles, authz.role_permissions, and
// authz.permissions to produce the de-duplicated set of (resource, action)
// tuples that a user is entitled to within a tenant.
const permissionsQuery = `
SELECT DISTINCT p.resource, p.action
FROM authz.user_roles ur
JOIN authz.role_permissions rp ON rp.role_id = ur.role_id
JOIN authz.permissions p      ON p.id       = rp.permission_id
WHERE ur.tenant_id  = $1
  AND ur.subject_id = $2
`

// GetPermissions resolves the permissions for the given user and tenant by
// querying the authz schema join chain.
func (s *PostgresStore) GetPermissions(ctx context.Context, tenantID, subjectID string) ([]Permission, error) {
	rows, err := s.pool.Query(ctx, permissionsQuery, tenantID, subjectID)
	if err != nil {
		return nil, fmt.Errorf("query permissions: %w", err)
	}
	defer rows.Close()

	perms, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (Permission, error) {
		var p Permission
		if err := row.Scan(&p.Resource, &p.Action); err != nil {
			return Permission{}, fmt.Errorf("scan permission row: %w", err)
		}
		return p, nil
	})
	if err != nil {
		return nil, fmt.Errorf("collect permission rows: %w", err)
	}

	return perms, nil
}

// ShadowPolicy represents a policy in shadow status.
type ShadowPolicy struct {
	ID             string
	Name           string
	DefinitionYAML string
	Status         string
}

// shadowPoliciesQuery fetches policies in 'shadow' status for a given tenant.
const shadowPoliciesQuery = `
SELECT p.id, p.name, pv.definition_yaml, p.status
FROM authz.policies p
JOIN authz.policy_versions pv ON pv.policy_id = p.id AND pv.version = p.current_version
WHERE p.tenant_id = $1
  AND p.status = 'shadow'
`

// GetShadowPolicies returns all shadow-mode policies for the given tenant.
func (s *PostgresStore) GetShadowPolicies(ctx context.Context, tenantID string) ([]ShadowPolicy, error) {
	rows, err := s.pool.Query(ctx, shadowPoliciesQuery, tenantID)
	if err != nil {
		return nil, fmt.Errorf("query shadow policies: %w", err)
	}
	defer rows.Close()

	policies, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (ShadowPolicy, error) {
		var p ShadowPolicy
		if err := row.Scan(&p.ID, &p.Name, &p.DefinitionYAML, &p.Status); err != nil {
			return ShadowPolicy{}, fmt.Errorf("scan shadow policy row: %w", err)
		}
		return p, nil
	})
	if err != nil {
		return nil, fmt.Errorf("collect shadow policy rows: %w", err)
	}

	return policies, nil
}
