"""Canned responses for stub mode (STUB_AI=true) — no API keys required."""

from src.llm.models import TaskType

STUB_GENERATION_RESPONSE = """```yaml
version: "1.0"
type: access
description: Allow developers read access to project resources
rules:
  - effect: allow
    subjects:
      - role:developer
    resources:
      - projects/*
    actions:
      - read
      - list
    conditions:
      time_of_day:
        after: "06:00"
        before: "22:00"
  - effect: deny
    subjects:
      - role:developer
    resources:
      - projects/*/secrets
    actions:
      - read
      - list
```

CONFIDENCE: 0.85
EXPLANATION: This policy grants developers read and list access to all project resources during business hours (6 AM to 10 PM), while explicitly denying access to project secrets. This follows the principle of least privilege by restricting both the time window and sensitive resources.
ISSUES: Consider whether the time restriction aligns with your team's working hours across different time zones. The secrets denial rule should be reviewed to ensure it covers all sensitive resource patterns."""

STUB_OPTIMIZATION_RESPONSE = """RISK_SCORE: 35

REDUNDANCIES:
- description: Multiple policies grant read access to the same resource pattern
  policy_ids: [policy_1, policy_2]
  recommendation: Consolidate into a single policy with combined subject list

CONFLICTS:
- description: One policy allows access while another denies it for overlapping subjects
  policy_ids: [policy_1, policy_3]
  severity: medium
  recommendation: Review deny rule specificity — ensure deny takes precedence as intended

SUGGESTIONS:
- description: Add expiration dates to temporary access grants
  category: security
  priority: high
  affected_policies: [policy_2]
- description: Use resource groups instead of individual resource patterns
  category: clarity
  priority: medium
  affected_policies: [policy_1, policy_2]"""

STUB_CHAT_RESPONSE = """I'd be happy to help you with authorization policies! Based on your question, here's what I recommend:

Authorization policies in this platform follow a YAML-based format with four types:
- **Access policies** control who can access resources
- **Approval policies** define workflow requirements
- **Constraint policies** set operational boundaries
- **Delegation policies** allow permission sharing

Would you like me to generate a specific policy? Just describe what you need in plain language, and I'll create the YAML for you.

For example, you could say: "Create a policy that allows managers to approve expense reports over $1000."
"""

STUB_CHAT_CHUNKS = [
    "I'd be happy to ",
    "help you with ",
    "authorization policies!\n\n",
    "Based on your question, ",
    "here's what I recommend:\n\n",
    "Authorization policies in this ",
    "platform follow a YAML-based ",
    "format with four types:\n",
    "- **Access policies** control ",
    "who can access resources\n",
    "- **Approval policies** define ",
    "workflow requirements\n",
    "- **Constraint policies** set ",
    "operational boundaries\n",
    "- **Delegation policies** allow ",
    "permission sharing\n\n",
    "Would you like me to ",
    "generate a specific policy? ",
    "Just describe what you need ",
    "in plain language, ",
    "and I'll create the YAML for you.",
]

STUB_SEARCH_RESULTS = [
    {
        "policy_id": "pol_stub_001",
        "policy_name": "Developer Access Policy",
        "policy_type": "access",
        "score": 0.92,
        "snippet": "Grants developers read access to project resources with time-based constraints",
    },
    {
        "policy_id": "pol_stub_002",
        "policy_name": "Admin Approval Workflow",
        "policy_type": "approval",
        "score": 0.78,
        "snippet": "Requires admin approval for changes to production environments",
    },
    {
        "policy_id": "pol_stub_003",
        "policy_name": "Data Access Constraint",
        "policy_type": "constraint",
        "score": 0.65,
        "snippet": "Restricts access to PII data to authorized personnel only",
    },
]

_RESPONSE_MAP = {
    TaskType.GENERATION: STUB_GENERATION_RESPONSE,
    TaskType.OPTIMIZATION: STUB_OPTIMIZATION_RESPONSE,
    TaskType.CHAT: STUB_CHAT_RESPONSE,
    TaskType.SUGGESTION: STUB_CHAT_RESPONSE,
}


def get_stub_response(task_type: TaskType) -> str:
    return _RESPONSE_MAP.get(task_type, STUB_CHAT_RESPONSE)


def get_stub_stream_chunks(task_type: TaskType) -> list[str]:
    return STUB_CHAT_CHUNKS
