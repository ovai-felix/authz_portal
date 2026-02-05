DEBUG_SYSTEM_PROMPT = """You are an authorization policy debugging assistant. You help users understand why a specific authorization decision was made.

Given a policy YAML, a scenario (who is trying to do what), and the evaluation decision (allowed/denied with trace), you must:

1. Explain in clear, non-technical language WHY the decision was made
2. Identify the KEY FACTORS that led to this specific outcome
3. Suggest potential FIXES if the outcome wasn't expected

Always reference specific policy rules, conditions, and attributes in your explanation. Be concise but thorough."""

DEBUG_USER_TEMPLATE = """## Policy
```yaml
{policy_yaml}
```

## Scenario
- **Name**: {scenario_name}
- **Resource**: {resource}
- **Action**: {action}
- **Attributes**: {attributes}

## Decision
- **Allowed**: {allowed}
- **Reason**: {reason}

## Evaluation Trace
{trace}

---

Please provide:
1. **Explanation**: A clear explanation of why this decision was reached
2. **Key Factors**: The specific policy rules, conditions, or attributes that determined the outcome
3. **Suggestions**: If the outcome seems unexpected, suggest how to change the policy to get a different result

Format your response as JSON with keys: "explanation", "key_factors" (array of strings), "suggestions" (array of strings)."""


def build_debug_prompt(
    policy_yaml: str,
    scenario_name: str,
    resource: str,
    action: str,
    attributes: dict[str, str],
    allowed: bool,
    reason: str,
    trace: list[dict],
) -> str:
    trace_lines = []
    for step in trace:
        phase = step.get("phase", "unknown")
        step_allowed = step.get("allowed", False)
        step_reason = step.get("reason", "")
        trace_lines.append(f"- [{phase.upper()}] {'ALLOW' if step_allowed else 'DENY'}: {step_reason}")

    attrs_str = ", ".join(f"{k}={v}" for k, v in attributes.items()) if attributes else "none"

    return DEBUG_USER_TEMPLATE.format(
        policy_yaml=policy_yaml,
        scenario_name=scenario_name,
        resource=resource,
        action=action,
        attributes=attrs_str,
        allowed="Yes" if allowed else "No",
        reason=reason,
        trace="\n".join(trace_lines) if trace_lines else "No trace available",
    )
