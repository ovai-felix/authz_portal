import { BaseValidator } from './base-validator';
import { NISTValidator } from './nist-validator';
import { HIPAAValidator } from './hipaa-validator';
import { FedRAMPValidator } from './fedramp-validator';
import { SOC2Validator } from './soc2-validator';
import { GDPRValidator } from './gdpr-validator';
import { PCIDSSValidator } from './pci-dss-validator';

export class ValidatorRegistry {
  private validators: Map<string, BaseValidator> = new Map();

  constructor() {
    this.register(new NISTValidator());
    this.register(new HIPAAValidator());
    this.register(new FedRAMPValidator());
    this.register(new SOC2Validator());
    this.register(new GDPRValidator());
    this.register(new PCIDSSValidator());
  }

  private register(validator: BaseValidator): void {
    this.validators.set(validator.frameworkCode, validator);
  }

  get(frameworkCode: string): BaseValidator | undefined {
    return this.validators.get(frameworkCode);
  }

  getAll(): BaseValidator[] {
    return Array.from(this.validators.values());
  }

  getCodes(): string[] {
    return Array.from(this.validators.keys());
  }
}
