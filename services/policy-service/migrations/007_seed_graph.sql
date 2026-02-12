-- ============================================================================
-- Seed a demo authorization graph for the dev tenant.
-- Creates principals, resources, actions, groups + edges between them.
-- ============================================================================

-- Use a known dev-tenant so the portal (stub auth) can see the data.
DO $$
DECLARE
  t UUID := '99999999-9999-9999-9999-999999999999';

  -- principals
  p_alice   UUID;
  p_bob     UUID;
  p_charlie UUID;
  p_svc_api UUID;

  -- groups
  g_eng     UUID;
  g_admin   UUID;
  g_viewer  UUID;

  -- resources
  r_patient UUID;
  r_billing UUID;
  r_config  UUID;
  r_reports UUID;
  r_api     UUID;

  -- actions
  a_read    UUID;
  a_write   UUID;
  a_delete  UUID;
  a_admin   UUID;
  a_invoke  UUID;

  -- conditions
  c_mfa     UUID;
  c_hours   UUID;

BEGIN
  -- Skip if already seeded
  IF EXISTS (SELECT 1 FROM authz.graph_nodes WHERE tenant_id = t LIMIT 1) THEN
    RAISE NOTICE 'Graph already seeded for dev tenant, skipping';
    RETURN;
  END IF;

  -- ==========================================================================
  -- Principal nodes
  -- ==========================================================================
  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'principal', 'Alice Chen', 'urn:authz:dev:internal:user:alice', '{"role":"senior_engineer","department":"engineering","clearance":3}')
  RETURNING id INTO p_alice;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'principal', 'Bob Martinez', 'urn:authz:dev:internal:user:bob', '{"role":"billing_admin","department":"finance","clearance":2}')
  RETURNING id INTO p_bob;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'principal', 'Charlie Nguyen', 'urn:authz:dev:internal:user:charlie', '{"role":"viewer","department":"support","clearance":1}')
  RETURNING id INTO p_charlie;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'principal', 'API Gateway', 'urn:authz:dev:internal:service:api-gw', '{"type":"service","mtls":true}')
  RETURNING id INTO p_svc_api;

  -- ==========================================================================
  -- Group nodes
  -- ==========================================================================
  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'group', 'Engineering Team', 'urn:authz:dev:internal:group:engineering', '{"description":"Engineering department"}')
  RETURNING id INTO g_eng;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'group', 'Admin Users', 'urn:authz:dev:internal:group:admins', '{"description":"System administrators"}')
  RETURNING id INTO g_admin;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'group', 'Read-Only Users', 'urn:authz:dev:internal:group:viewers', '{"description":"Read-only access users"}')
  RETURNING id INTO g_viewer;

  -- ==========================================================================
  -- Resource nodes
  -- ==========================================================================
  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'resource', 'Patient Records', 'urn:authz:dev:internal:resource:patient-records', '{"classification":"phi","sensitivity":"high"}')
  RETURNING id INTO r_patient;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'resource', 'Billing Data', 'urn:authz:dev:internal:resource:billing', '{"classification":"pii","sensitivity":"high"}')
  RETURNING id INTO r_billing;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'resource', 'System Config', 'urn:authz:dev:internal:resource:config', '{"classification":"internal","sensitivity":"medium"}')
  RETURNING id INTO r_config;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'resource', 'Reports Dashboard', 'urn:authz:dev:internal:resource:reports', '{"classification":"internal","sensitivity":"low"}')
  RETURNING id INTO r_reports;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'resource', 'REST API', 'urn:authz:dev:internal:resource:api', '{"classification":"public","sensitivity":"medium"}')
  RETURNING id INTO r_api;

  -- ==========================================================================
  -- Action nodes
  -- ==========================================================================
  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'action', 'Read', 'urn:authz:dev:internal:action:read', '{}')
  RETURNING id INTO a_read;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'action', 'Write', 'urn:authz:dev:internal:action:write', '{}')
  RETURNING id INTO a_write;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'action', 'Delete', 'urn:authz:dev:internal:action:delete', '{}')
  RETURNING id INTO a_delete;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'action', 'Admin', 'urn:authz:dev:internal:action:admin', '{}')
  RETURNING id INTO a_admin;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'action', 'Invoke', 'urn:authz:dev:internal:action:invoke', '{}')
  RETURNING id INTO a_invoke;

  -- ==========================================================================
  -- Condition nodes
  -- ==========================================================================
  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'condition', 'MFA Required', 'urn:authz:dev:internal:condition:mfa', '{"type":"mfa","enforcement":"required"}')
  RETURNING id INTO c_mfa;

  INSERT INTO authz.graph_nodes (tenant_id, node_type, name, urn, attributes)
  VALUES (t, 'condition', 'Business Hours Only', 'urn:authz:dev:internal:condition:business-hours', '{"type":"time","hours_start":9,"hours_end":17,"timezone":"America/New_York"}')
  RETURNING id INTO c_hours;

  -- ==========================================================================
  -- Edges: group membership (member_of)
  -- ==========================================================================
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, p_alice, g_eng, 'member_of', 10);

  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, p_alice, g_admin, 'member_of', 10);

  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, p_bob, g_admin, 'member_of', 10);

  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, p_charlie, g_viewer, 'member_of', 10);

  -- ==========================================================================
  -- Edges: group → resource permissions (permits / denies)
  -- ==========================================================================

  -- Engineering team can read/write patient records (with MFA condition)
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority, conditions)
  VALUES (t, g_eng, r_patient, 'permits', 20, '{"actions":["read","write"],"requires":"mfa"}');

  -- Admin users can do everything on system config
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, g_admin, r_config, 'permits', 20);

  -- Admin users can admin billing data
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, g_admin, r_billing, 'permits', 20);

  -- Viewers can read reports
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, g_viewer, r_reports, 'permits', 10);

  -- Viewers are denied access to patient records
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, g_viewer, r_patient, 'denies', 30);

  -- API Gateway can invoke the REST API
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, p_svc_api, r_api, 'permits', 15);

  -- ==========================================================================
  -- Edges: condition requirements (requires)
  -- ==========================================================================

  -- Patient records require MFA
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, r_patient, c_mfa, 'requires', 50);

  -- Billing data requires business hours
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, r_billing, c_hours, 'requires', 50);

  -- ==========================================================================
  -- Edges: resource containment (contains)
  -- ==========================================================================

  -- Reports dashboard contains billing data view
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, r_reports, r_billing, 'contains', 5);

  -- REST API contains patient records endpoint
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority)
  VALUES (t, r_api, r_patient, 'contains', 5);

  -- ==========================================================================
  -- Edges: delegation
  -- ==========================================================================

  -- Alice delegates to Bob for billing
  INSERT INTO authz.graph_edges (tenant_id, source_node_id, target_node_id, edge_type, priority, valid_until)
  VALUES (t, p_alice, p_bob, 'delegates', 10, now() + interval '30 days');

  RAISE NOTICE 'Graph seeded with % nodes', (SELECT count(*) FROM authz.graph_nodes WHERE tenant_id = t);
END;
$$;
