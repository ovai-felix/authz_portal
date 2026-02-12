-- ============================================================================
-- Policy Graph — nodes (principals, resources, actions, etc.) and edges
-- (permits, denies, member_of, etc.) forming the authorization graph.
-- ============================================================================

CREATE TABLE IF NOT EXISTS authz.graph_nodes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL,
  node_type   TEXT NOT NULL CHECK (node_type IN ('principal', 'resource', 'action', 'condition', 'group', 'organization')),
  name        TEXT NOT NULL,
  urn         TEXT,
  attributes  JSONB DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (tenant_id, node_type, name)
);

CREATE INDEX IF NOT EXISTS idx_graph_nodes_tenant ON authz.graph_nodes (tenant_id);
CREATE INDEX IF NOT EXISTS idx_graph_nodes_urn ON authz.graph_nodes (urn) WHERE urn IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_graph_nodes_type ON authz.graph_nodes (tenant_id, node_type);

ALTER TABLE authz.graph_nodes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS graph_nodes_tenant_isolation ON authz.graph_nodes;
CREATE POLICY graph_nodes_tenant_isolation ON authz.graph_nodes
  USING (tenant_id::text = current_setting('app.current_tenant', true));

-- ============================================================================

CREATE TABLE IF NOT EXISTS authz.graph_edges (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL,
  source_node_id  UUID NOT NULL REFERENCES authz.graph_nodes(id) ON DELETE CASCADE,
  target_node_id  UUID NOT NULL REFERENCES authz.graph_nodes(id) ON DELETE CASCADE,
  edge_type       TEXT NOT NULL CHECK (edge_type IN ('permits', 'denies', 'member_of', 'contains', 'delegates', 'inherits', 'requires')),
  policy_id       UUID REFERENCES authz.policies(id),
  priority        INTEGER NOT NULL DEFAULT 0,
  conditions      JSONB DEFAULT '{}'::jsonb,
  valid_from      TIMESTAMPTZ,
  valid_until     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (tenant_id, source_node_id, target_node_id, edge_type)
);

CREATE INDEX IF NOT EXISTS idx_graph_edges_tenant ON authz.graph_edges (tenant_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_source ON authz.graph_edges (source_node_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_target ON authz.graph_edges (target_node_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_policy ON authz.graph_edges (policy_id) WHERE policy_id IS NOT NULL;

ALTER TABLE authz.graph_edges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS graph_edges_tenant_isolation ON authz.graph_edges;
CREATE POLICY graph_edges_tenant_isolation ON authz.graph_edges
  USING (tenant_id::text = current_setting('app.current_tenant', true));
