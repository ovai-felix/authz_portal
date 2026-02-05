import { BaseFix } from "./base-fix";
import { SessionTimeoutFix } from "./session-timeout-fix";
import { MfaFix } from "./mfa-fix";
import { DataMaskingFix } from "./data-masking-fix";
import { AuditLevelFix } from "./audit-level-fix";

export class FixRegistry {
  private fixes: Map<string, BaseFix> = new Map();

  constructor() {
    this.register(new SessionTimeoutFix());
    this.register(new MfaFix());
    this.register(new DataMaskingFix());
    this.register(new AuditLevelFix());
  }

  private register(fix: BaseFix): void {
    this.fixes.set(fix.fixType, fix);
  }

  get(fixType: string): BaseFix | undefined {
    return this.fixes.get(fixType);
  }

  getAll(): BaseFix[] {
    return Array.from(this.fixes.values());
  }

  getTypes(): string[] {
    return Array.from(this.fixes.keys());
  }
}
