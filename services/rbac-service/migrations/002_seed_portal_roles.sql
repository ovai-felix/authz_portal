INSERT INTO authz.portal_roles (id, name, description)
VALUES
    ('00000000-0000-0000-0000-000000000001', 'Portal:Owner', 'Full administrative control for tenant-level configuration'),
    ('00000000-0000-0000-0000-000000000002', 'Portal:Admin', 'Manage policies, roles, and assignments'),
    ('00000000-0000-0000-0000-000000000003', 'Portal:Approver', 'Approve policy lifecycle transitions'),
    ('00000000-0000-0000-0000-000000000004', 'Portal:Auditor', 'Read-only audit access'),
    ('00000000-0000-0000-0000-000000000005', 'Portal:Developer', 'Manage lower-environment configurations'),
    ('00000000-0000-0000-0000-000000000006', 'Portal:Support', 'Perform delegated end-user support actions'),
    ('00000000-0000-0000-0000-000000000007', 'Portal:Viewer', 'Read-only access to portal data')
ON CONFLICT (name) DO NOTHING;