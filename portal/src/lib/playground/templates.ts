import type { PlaygroundTemplate } from "@/types/playground";

export const playgroundTemplates: PlaygroundTemplate[] = [
  {
    id: "healthcare-hipaa",
    name: "Healthcare HIPAA",
    description: "HIPAA-compliant access control for protected health information (PHI)",
    category: "Healthcare",
    policy_yaml: `# Healthcare HIPAA Access Policy
permissions:
  - resource: "patient_records"
    action: "read"
  - resource: "patient_records"
    action: "write"
  - resource: "lab_results"
    action: "read"

abac_policies:
  - name: "hipaa-phi-access"
    priority: 10
    effect: "allow"
    resource_pattern: "patient_records"
    action_pattern: "*"
    conditions:
      - attribute_source: "subject"
        attribute_key: "role"
        operator: "in"
        value: ["physician", "nurse", "specialist"]
      - attribute_source: "context"
        attribute_key: "treatment_relationship"
        operator: "eq"
        value: "true"

  - name: "deny-external-access"
    priority: 20
    effect: "deny"
    resource_pattern: "patient_records"
    action_pattern: "*"
    conditions:
      - attribute_source: "environment"
        attribute_key: "network"
        operator: "eq"
        value: "external"
`,
    scenarios: [
      {
        name: "Physician reads patient record (internal)",
        resource: "patient_records",
        action: "read",
        attributes: {
          "subject.role": "physician",
          "context.treatment_relationship": "true",
          "environment.network": "internal",
        },
        expected_allowed: true,
      },
      {
        name: "Nurse writes record (external network)",
        resource: "patient_records",
        action: "write",
        attributes: {
          "subject.role": "nurse",
          "context.treatment_relationship": "true",
          "environment.network": "external",
        },
        expected_allowed: false,
      },
      {
        name: "Admin reads lab results",
        resource: "lab_results",
        action: "read",
        attributes: {
          "subject.role": "admin",
          "environment.network": "internal",
        },
        expected_allowed: true,
      },
    ],
  },
  {
    id: "federal-fedramp",
    name: "Federal FedRAMP",
    description: "FedRAMP-aligned access controls with clearance levels and MFA",
    category: "Government",
    policy_yaml: `# Federal FedRAMP Access Policy
permissions:
  - resource: "classified_docs"
    action: "read"
  - resource: "classified_docs"
    action: "write"
  - resource: "public_docs"
    action: "read"

abac_policies:
  - name: "clearance-check"
    priority: 10
    effect: "allow"
    resource_pattern: "classified_docs"
    action_pattern: "*"
    conditions:
      - attribute_source: "subject"
        attribute_key: "clearance_level"
        operator: "gte"
        value: 3
      - attribute_source: "context"
        attribute_key: "mfa_verified"
        operator: "eq"
        value: "true"

  - name: "deny-without-mfa"
    priority: 20
    effect: "deny"
    resource_pattern: "classified_docs"
    action_pattern: "*"
    conditions:
      - attribute_source: "context"
        attribute_key: "mfa_verified"
        operator: "neq"
        value: "true"
`,
    scenarios: [
      {
        name: "Cleared user reads classified (with MFA)",
        resource: "classified_docs",
        action: "read",
        attributes: {
          "subject.clearance_level": "4",
          "context.mfa_verified": "true",
        },
        expected_allowed: true,
      },
      {
        name: "Low clearance user reads classified",
        resource: "classified_docs",
        action: "read",
        attributes: {
          "subject.clearance_level": "1",
          "context.mfa_verified": "true",
        },
        expected_allowed: false,
      },
      {
        name: "Cleared user without MFA",
        resource: "classified_docs",
        action: "read",
        attributes: {
          "subject.clearance_level": "5",
          "context.mfa_verified": "false",
        },
        expected_allowed: false,
      },
    ],
  },
  {
    id: "financial-sox",
    name: "Financial SOX",
    description: "SOX-compliant separation of duties for financial operations",
    category: "Finance",
    policy_yaml: `# Financial SOX Compliance Policy
permissions:
  - resource: "transactions"
    action: "create"
  - resource: "transactions"
    action: "approve"
  - resource: "reports"
    action: "read"

abac_policies:
  - name: "separation-of-duties"
    priority: 20
    effect: "deny"
    resource_pattern: "transactions"
    action_pattern: "approve"
    conditions:
      - attribute_source: "context"
        attribute_key: "is_creator"
        operator: "eq"
        value: "true"

  - name: "manager-approval"
    priority: 10
    effect: "allow"
    resource_pattern: "transactions"
    action_pattern: "approve"
    conditions:
      - attribute_source: "subject"
        attribute_key: "role"
        operator: "eq"
        value: "manager"
      - attribute_source: "context"
        attribute_key: "amount_usd"
        operator: "lte"
        value: 50000
`,
    scenarios: [
      {
        name: "Manager approves transaction (not creator)",
        resource: "transactions",
        action: "approve",
        attributes: {
          "subject.role": "manager",
          "context.is_creator": "false",
          "context.amount_usd": "25000",
        },
        expected_allowed: true,
      },
      {
        name: "Creator tries to approve own transaction",
        resource: "transactions",
        action: "approve",
        attributes: {
          "subject.role": "manager",
          "context.is_creator": "true",
          "context.amount_usd": "10000",
        },
        expected_allowed: false,
      },
      {
        name: "Manager approves large transaction",
        resource: "transactions",
        action: "approve",
        attributes: {
          "subject.role": "manager",
          "context.is_creator": "false",
          "context.amount_usd": "100000",
        },
        expected_allowed: false,
      },
    ],
  },
  {
    id: "saas-multitenant",
    name: "SaaS Multi-tenant",
    description: "Multi-tenant SaaS with plan-based feature gating and role hierarchy",
    category: "SaaS",
    policy_yaml: `# SaaS Multi-tenant Policy
permissions:
  - resource: "projects"
    action: "read"
  - resource: "projects"
    action: "write"
  - resource: "analytics"
    action: "read"
  - resource: "admin_panel"
    action: "read"

abac_policies:
  - name: "plan-feature-gate"
    priority: 10
    effect: "allow"
    resource_pattern: "analytics"
    action_pattern: "*"
    conditions:
      - attribute_source: "context"
        attribute_key: "plan"
        operator: "in"
        value: ["pro", "enterprise"]

  - name: "admin-only"
    priority: 15
    effect: "deny"
    resource_pattern: "admin_panel"
    action_pattern: "*"
    conditions:
      - attribute_source: "subject"
        attribute_key: "role"
        operator: "neq"
        value: "admin"
`,
    scenarios: [
      {
        name: "Pro user accesses analytics",
        resource: "analytics",
        action: "read",
        attributes: {
          "subject.role": "member",
          "context.plan": "pro",
        },
        expected_allowed: true,
      },
      {
        name: "Free user accesses analytics",
        resource: "analytics",
        action: "read",
        attributes: {
          "subject.role": "member",
          "context.plan": "free",
        },
        expected_allowed: false,
      },
      {
        name: "Non-admin accesses admin panel",
        resource: "admin_panel",
        action: "read",
        attributes: {
          "subject.role": "member",
        },
        expected_allowed: false,
      },
      {
        name: "Admin accesses admin panel",
        resource: "admin_panel",
        action: "read",
        attributes: {
          "subject.role": "admin",
        },
        expected_allowed: true,
      },
    ],
  },
];
