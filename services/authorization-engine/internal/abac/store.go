package abac

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// ABACStore abstracts read access to ABAC policy data.
type ABACStore interface {
	// GetPolicies returns all enabled ABAC policies for a tenant that match
	// the given resource pattern. Conditions are eagerly loaded.
	GetPolicies(ctx context.Context, tenantID, resource string) ([]ABACPolicy, error)
}

// PostgresABACStore loads ABAC policies and conditions from PostgreSQL.
type PostgresABACStore struct {
	pool *pgxpool.Pool
}

// NewPostgresABACStore creates a new store backed by the provided connection pool.
func NewPostgresABACStore(pool *pgxpool.Pool) *PostgresABACStore {
	return &PostgresABACStore{pool: pool}
}

const abacPoliciesQuery = `
SELECT
    p.id, p.tenant_id, p.name, p.description, p.priority, p.effect,
    p.resource_pattern, p.action_pattern, p.enabled
FROM authz.abac_policies p
WHERE p.tenant_id = $1
  AND p.enabled = true
ORDER BY p.priority DESC
`

const abacConditionsQuery = `
SELECT c.id, c.policy_id, c.attribute_source, c.attribute_key, c.operator, c.value
FROM authz.abac_conditions c
WHERE c.policy_id = ANY($1)
ORDER BY c.policy_id, c.id
`

// GetPolicies loads all enabled ABAC policies for the tenant, along with
// their conditions. The resource parameter is reserved for future server-side
// filtering but currently all enabled policies are returned.
func (s *PostgresABACStore) GetPolicies(ctx context.Context, tenantID, resource string) ([]ABACPolicy, error) {
	rows, err := s.pool.Query(ctx, abacPoliciesQuery, tenantID)
	if err != nil {
		return nil, fmt.Errorf("query abac policies: %w", err)
	}
	defer rows.Close()

	policies, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (ABACPolicy, error) {
		var p ABACPolicy
		if err := row.Scan(
			&p.ID, &p.TenantID, &p.Name, &p.Description, &p.Priority, &p.Effect,
			&p.ResourcePattern, &p.ActionPattern, &p.Enabled,
		); err != nil {
			return ABACPolicy{}, fmt.Errorf("scan abac policy: %w", err)
		}
		p.Conditions = []Condition{}
		return p, nil
	})
	if err != nil {
		return nil, fmt.Errorf("collect abac policies: %w", err)
	}

	if len(policies) == 0 {
		return policies, nil
	}

	// Collect policy IDs for batch condition loading
	policyIDs := make([]string, len(policies))
	policyMap := make(map[string]*ABACPolicy, len(policies))
	for i := range policies {
		policyIDs[i] = policies[i].ID
		policyMap[policies[i].ID] = &policies[i]
	}

	// Load conditions
	condRows, err := s.pool.Query(ctx, abacConditionsQuery, policyIDs)
	if err != nil {
		return nil, fmt.Errorf("query abac conditions: %w", err)
	}
	defer condRows.Close()

	conditions, err := pgx.CollectRows(condRows, func(row pgx.CollectableRow) (Condition, error) {
		var c Condition
		if err := row.Scan(&c.ID, &c.PolicyID, &c.AttributeSource, &c.AttributeKey, &c.Operator, &c.Value); err != nil {
			return Condition{}, fmt.Errorf("scan abac condition: %w", err)
		}
		return c, nil
	})
	if err != nil {
		return nil, fmt.Errorf("collect abac conditions: %w", err)
	}

	// Attach conditions to their policies
	for _, c := range conditions {
		if p, ok := policyMap[c.PolicyID]; ok {
			p.Conditions = append(p.Conditions, c)
		}
	}

	return policies, nil
}
