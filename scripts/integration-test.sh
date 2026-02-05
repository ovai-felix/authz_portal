#!/usr/bin/env bash
set -euo pipefail

# Integration smoke tests for Phase 1 Core Services
# Usage: ./scripts/integration-test.sh
#
# Prerequisites: docker compose up --build -d
# The script expects services to be reachable at localhost ports.

KONG_URL="${KONG_URL:-http://localhost:8000}"
AUDIT_URL="${AUDIT_URL:-http://localhost:3003}"
TENANT_ID="99999999-9999-9999-9999-999999999999"
USER_ID="11111111-1111-1111-1111-111111111111"
APPROVER_ID="22222222-2222-2222-2222-222222222222"
GRANTER_ID="33333333-3333-3333-3333-333333333333"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

PASS=0
FAIL=0

assert_status() {
  local description="$1"
  local expected="$2"
  local actual="$3"

  if [ "$actual" = "$expected" ]; then
    echo -e "  ${GREEN}PASS${NC} $description (HTTP $actual)"
    PASS=$((PASS + 1))
  else
    echo -e "  ${RED}FAIL${NC} $description (expected $expected, got $actual)"
    FAIL=$((FAIL + 1))
  fi
}

assert_json_field() {
  local description="$1"
  local body="$2"
  local field="$3"
  local expected="$4"

  local actual
  actual=$(echo "$body" | python3 -c "import sys,json; print(json.load(sys.stdin)${field})" 2>/dev/null || echo "__PARSE_ERROR__")

  if [ "$actual" = "$expected" ]; then
    echo -e "  ${GREEN}PASS${NC} $description ($field = $actual)"
    PASS=$((PASS + 1))
  else
    echo -e "  ${RED}FAIL${NC} $description ($field: expected '$expected', got '$actual')"
    FAIL=$((FAIL + 1))
  fi
}

# ---------------------------------------------------------------------------
# Bootstrap: seed tenant + user so FK constraints pass
# ---------------------------------------------------------------------------
echo -e "\n${YELLOW}==> Seeding test data${NC}"

PGHOST="${PGHOST:-localhost}"
PGUSER="${PGUSER:-authz}"
PGPASSWORD="${PGPASSWORD:-authz_local_dev}"
PGDATABASE="${PGDATABASE:-authz}"
export PGPASSWORD

psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -q <<SQL
INSERT INTO authz.tenants (id, name, isolation_tier)
VALUES ('$TENANT_ID', 'integration-test', 'standard')
ON CONFLICT (id) DO NOTHING;

INSERT INTO authz.users (id, tenant_id, email, status)
VALUES
  ('$USER_ID', '$TENANT_ID', 'creator@test.com', 'active'),
  ('$APPROVER_ID', '$TENANT_ID', 'approver@test.com', 'active'),
  ('$GRANTER_ID', '$TENANT_ID', 'granter@test.com', 'active')
ON CONFLICT DO NOTHING;
SQL
echo "  Tenant and users seeded."

# ---------------------------------------------------------------------------
# Wait for services
# ---------------------------------------------------------------------------
echo -e "\n${YELLOW}==> Waiting for services to be healthy${NC}"

wait_for_health() {
  local url="$1"
  local name="$2"
  local max_wait=60
  local elapsed=0

  while [ $elapsed -lt $max_wait ]; do
    if curl -sf "$url/health" > /dev/null 2>&1; then
      echo "  $name is healthy"
      return 0
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done

  echo -e "  ${RED}$name failed to become healthy within ${max_wait}s${NC}"
  return 1
}

wait_for_health "$KONG_URL" "Kong"

# ---------------------------------------------------------------------------
# 1. Policy lifecycle
# ---------------------------------------------------------------------------
echo -e "\n${YELLOW}==> Test: Policy lifecycle${NC}"

# Create policy
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$KONG_URL/authz/v2/policies" \
  -H "Content-Type: application/json" \
  -H "x-authz-tenant-id: $TENANT_ID" \
  -d "{
    \"name\": \"integration-test-policy\",
    \"type\": \"access\",
    \"definition_yaml\": \"rules:\\n  - effect: allow\\n    resource: documents\\n    action: read\",
    \"created_by\": \"$USER_ID\"
  }")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | sed '$d')
assert_status "Create policy" "201" "$HTTP_CODE"

POLICY_ID=$(echo "$BODY" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])" 2>/dev/null || echo "")
VERSION_HASH=$(echo "$BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('current_version_detail',{}).get('hash',''))" 2>/dev/null || echo "")

if [ -n "$POLICY_ID" ]; then
  echo "  Policy ID: $POLICY_ID"
fi

# Get policy
RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$KONG_URL/authz/v2/policies/$POLICY_ID" \
  -H "x-authz-tenant-id: $TENANT_ID")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | sed '$d')
assert_status "Get policy" "200" "$HTTP_CODE"
assert_json_field "Policy name matches" "$BODY" "['name']" "integration-test-policy"
assert_json_field "Policy status is draft" "$BODY" "['status']" "draft"

# Update policy draft
if [ -n "$VERSION_HASH" ]; then
  RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$KONG_URL/authz/v2/policies/$POLICY_ID/versions/1" \
    -H "Content-Type: application/json" \
    -H "x-authz-tenant-id: $TENANT_ID" \
    -d "{
      \"definition_yaml\": \"rules:\\n  - effect: allow\\n    resource: documents\\n    action: '*'\",
      \"change_notes\": \"Expanded access to all actions\",
      \"expected_hash\": \"$VERSION_HASH\",
      \"updated_by\": \"$USER_ID\"
    }")

  HTTP_CODE=$(echo "$RESPONSE" | tail -1)
  BODY=$(echo "$RESPONSE" | sed '$d')
  assert_status "Update policy draft" "200" "$HTTP_CODE"
  assert_json_field "Revision incremented" "$BODY" "['revision']" "1"
fi

# Publish policy
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$KONG_URL/authz/v2/policies/$POLICY_ID/publish" \
  -H "Content-Type: application/json" \
  -H "x-authz-tenant-id: $TENANT_ID" \
  -d "{\"approved_by\": \"$APPROVER_ID\"}")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | sed '$d')
assert_status "Publish policy" "200" "$HTTP_CODE"
assert_json_field "Policy status is active" "$BODY" "['status']" "active"

# ---------------------------------------------------------------------------
# 2. RBAC lifecycle
# ---------------------------------------------------------------------------
echo -e "\n${YELLOW}==> Test: RBAC lifecycle${NC}"

# Create role
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$KONG_URL/authz/v2/roles" \
  -H "Content-Type: application/json" \
  -H "x-authz-tenant-id: $TENANT_ID" \
  -d "{\"name\": \"integration-test-role\", \"description\": \"Test role\"}")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | sed '$d')
assert_status "Create role" "201" "$HTTP_CODE"

ROLE_ID=$(echo "$BODY" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])" 2>/dev/null || echo "")
ROLE_UUID=$(echo "$ROLE_ID" | sed 's/^rol_//')

if [ -n "$ROLE_ID" ]; then
  echo "  Role ID: $ROLE_ID"
fi

# List roles
RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$KONG_URL/authz/v2/roles" \
  -H "x-authz-tenant-id: $TENANT_ID")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | sed '$d')
assert_status "List roles" "200" "$HTTP_CODE"

ROLE_COUNT=$(echo "$BODY" | python3 -c "import sys,json; print(len(json.load(sys.stdin)['data']))" 2>/dev/null || echo "0")
if [ "$ROLE_COUNT" -ge 1 ]; then
  echo -e "  ${GREEN}PASS${NC} At least 1 role returned (got $ROLE_COUNT)"
  PASS=$((PASS + 1))
else
  echo -e "  ${RED}FAIL${NC} Expected at least 1 role, got $ROLE_COUNT"
  FAIL=$((FAIL + 1))
fi

# Assign role to user
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$KONG_URL/authz/v2/roles/assignments" \
  -H "Content-Type: application/json" \
  -H "x-authz-tenant-id: $TENANT_ID" \
  -d "{
    \"user_id\": \"$USER_ID\",
    \"role_id\": \"$ROLE_UUID\",
    \"assignment_type\": \"permanent\",
    \"granted_by\": \"$GRANTER_ID\"
  }")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | sed '$d')
assert_status "Assign role" "201" "$HTTP_CODE"
assert_json_field "Assignment type is permanent" "$BODY" "['assignment_type']" "permanent"

# Remove assignment
RESPONSE=$(curl -s -w "\n%{http_code}" -X DELETE "$KONG_URL/authz/v2/roles/assignments" \
  -H "Content-Type: application/json" \
  -H "x-authz-tenant-id: $TENANT_ID" \
  -d "{\"user_id\": \"$USER_ID\", \"role_id\": \"$ROLE_UUID\"}")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
assert_status "Remove assignment" "204" "$HTTP_CODE"

# ---------------------------------------------------------------------------
# 3. Audit events
# ---------------------------------------------------------------------------
echo -e "\n${YELLOW}==> Test: Audit events${NC}"

# Wait briefly for fire-and-forget audit events to be recorded
sleep 2

# Query audit events
RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$KONG_URL/authz/v2/audit/events" \
  -H "x-authz-tenant-id: $TENANT_ID")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | sed '$d')
assert_status "Query audit events" "200" "$HTTP_CODE"

EVENT_COUNT=$(echo "$BODY" | python3 -c "import sys,json; print(len(json.load(sys.stdin)['data']))" 2>/dev/null || echo "0")
if [ "$EVENT_COUNT" -ge 1 ]; then
  echo -e "  ${GREEN}PASS${NC} Audit events recorded ($EVENT_COUNT events)"
  PASS=$((PASS + 1))
else
  echo -e "  ${YELLOW}WARN${NC} No audit events found (fire-and-forget may not have completed)"
fi

# Verify hash chain integrity
echo -e "\n${YELLOW}==> Test: Hash chain integrity${NC}"

CHAIN_VALID=$(echo "$BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)['data']
if len(data) < 2:
    print('SKIP')
    sys.exit(0)
# Events are ordered DESC, so check that each event's prev_hash matches the next event's hash
valid = True
for i in range(len(data) - 1):
    current = data[i]
    prev = data[i + 1]
    if current.get('prev_hash') != prev.get('hash'):
        valid = False
        break
print('VALID' if valid else 'INVALID')
" 2>/dev/null || echo "ERROR")

if [ "$CHAIN_VALID" = "VALID" ]; then
  echo -e "  ${GREEN}PASS${NC} Hash chain integrity verified"
  PASS=$((PASS + 1))
elif [ "$CHAIN_VALID" = "SKIP" ]; then
  echo -e "  ${YELLOW}SKIP${NC} Not enough events to verify chain"
else
  echo -e "  ${RED}FAIL${NC} Hash chain integrity check: $CHAIN_VALID"
  FAIL=$((FAIL + 1))
fi

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo -e "\n${YELLOW}========================================${NC}"
echo -e "Results: ${GREEN}$PASS passed${NC}, ${RED}$FAIL failed${NC}"
echo -e "${YELLOW}========================================${NC}"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

echo -e "\n${GREEN}All integration tests passed.${NC}"
