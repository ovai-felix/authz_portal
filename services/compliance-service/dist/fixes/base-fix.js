"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseFix = void 0;
const yaml_1 = __importDefault(require("yaml"));
class BaseFix {
    execute(yamlStr) {
        let policy;
        try {
            policy = yaml_1.default.parse(yamlStr);
        }
        catch {
            return {
                fixed: false,
                original_yaml: yamlStr,
                fixed_yaml: yamlStr,
                description: "Failed to parse YAML",
            };
        }
        const fixed = this.apply(policy);
        const fixedYaml = yaml_1.default.stringify(fixed);
        return {
            fixed: fixedYaml !== yamlStr,
            original_yaml: yamlStr,
            fixed_yaml: fixedYaml,
            description: this.description,
        };
    }
}
exports.BaseFix = BaseFix;
