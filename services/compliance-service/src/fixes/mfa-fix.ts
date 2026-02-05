import { BaseFix, PolicyDefinition } from "./base-fix";

export class MfaFix extends BaseFix {
  fixType = "mfa";
  controlId = "IA-2(1)";
  description = "Adds MFA condition requiring TOTP or WebAuthn authentication";

  apply(policy: PolicyDefinition): PolicyDefinition {
    const conditions = policy.conditions || {};

    return {
      ...policy,
      conditions: {
        ...conditions,
        mfa_required: true,
        authentication: {
          method: "mfa",
          allowed_factors: ["totp", "webauthn"],
        },
      },
    };
  }
}
