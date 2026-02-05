#!/bin/sh
set -e

echo "==> Waiting for PostgreSQL..."
until pg_isready -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" > /dev/null 2>&1; do
  sleep 1
done
echo "==> PostgreSQL is ready"

# Run migrations in dependency order.
# Policy-service migrations create the authz schema and base tables (tenants, users).
# RBAC-service migrations depend on those tables.
# Audit-service migrations depend on authz.tenants.

echo "==> Running policy-service migrations..."
for f in /migrations/policy-service/*.sql; do
  echo "    Applying $(basename "$f")"
  psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -f "$f" --set ON_ERROR_STOP=1
done

echo "==> Running rbac-service migrations..."
for f in /migrations/rbac-service/*.sql; do
  echo "    Applying $(basename "$f")"
  psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -f "$f" --set ON_ERROR_STOP=1
done

echo "==> Running audit-service migrations..."
for f in /migrations/audit-service/*.sql; do
  echo "    Applying $(basename "$f")"
  psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -f "$f" --set ON_ERROR_STOP=1
done

echo "==> Running compliance-service migrations..."
for f in /migrations/compliance-service/*.sql; do
  echo "    Applying $(basename "$f")"
  psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -f "$f" --set ON_ERROR_STOP=1
done

echo "==> Running analytics-service migrations..."
for f in /migrations/analytics-service/*.sql; do
  echo "    Applying $(basename "$f")"
  psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -f "$f" --set ON_ERROR_STOP=1
done

echo "==> All migrations applied successfully"
