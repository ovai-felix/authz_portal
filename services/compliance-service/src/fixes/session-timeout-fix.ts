import { BaseFix, PolicyDefinition } from "./base-fix";

export class SessionTimeoutFix extends BaseFix {
  fixType = "session-timeout";
  controlId = "AC-11";
  description = "Adds session_timeout obligation with 15-minute (900s) maximum";

  apply(policy: PolicyDefinition): PolicyDefinition {
    const obligations = policy.obligations || [];
    const existing = obligations.findIndex((o) => o.type === "session_timeout");

    if (existing >= 0) {
      obligations[existing] = {
        ...obligations[existing],
        type: "session_timeout",
        timeout_seconds: 900,
      };
    } else {
      obligations.push({
        type: "session_timeout",
        timeout_seconds: 900,
      });
    }

    return { ...policy, obligations };
  }
}
