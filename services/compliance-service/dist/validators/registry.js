"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidatorRegistry = void 0;
const nist_validator_1 = require("./nist-validator");
const hipaa_validator_1 = require("./hipaa-validator");
const fedramp_validator_1 = require("./fedramp-validator");
const soc2_validator_1 = require("./soc2-validator");
const gdpr_validator_1 = require("./gdpr-validator");
const pci_dss_validator_1 = require("./pci-dss-validator");
class ValidatorRegistry {
    validators = new Map();
    constructor() {
        this.register(new nist_validator_1.NISTValidator());
        this.register(new hipaa_validator_1.HIPAAValidator());
        this.register(new fedramp_validator_1.FedRAMPValidator());
        this.register(new soc2_validator_1.SOC2Validator());
        this.register(new gdpr_validator_1.GDPRValidator());
        this.register(new pci_dss_validator_1.PCIDSSValidator());
    }
    register(validator) {
        this.validators.set(validator.frameworkCode, validator);
    }
    get(frameworkCode) {
        return this.validators.get(frameworkCode);
    }
    getAll() {
        return Array.from(this.validators.values());
    }
    getCodes() {
        return Array.from(this.validators.keys());
    }
}
exports.ValidatorRegistry = ValidatorRegistry;
