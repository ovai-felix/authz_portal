import YAML from "yaml";

export interface FixResult {
  fixed: boolean;
  original_yaml: string;
  fixed_yaml: string;
  description: string;
}

export interface PolicyDefinition {
  name?: string;
  description?: string;
  rules?: Array<Record<string, unknown>>;
  conditions?: Record<string, unknown>;
  obligations?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export abstract class BaseFix {
  abstract fixType: string;
  abstract controlId: string;
  abstract description: string;

  abstract apply(policy: PolicyDefinition): PolicyDefinition;

  execute(yamlStr: string): FixResult {
    let policy: PolicyDefinition;
    try {
      policy = YAML.parse(yamlStr) as PolicyDefinition;
    } catch {
      return {
        fixed: false,
        original_yaml: yamlStr,
        fixed_yaml: yamlStr,
        description: "Failed to parse YAML",
      };
    }

    const fixed = this.apply(policy);
    const fixedYaml = YAML.stringify(fixed);

    return {
      fixed: fixedYaml !== yamlStr,
      original_yaml: yamlStr,
      fixed_yaml: fixedYaml,
      description: this.description,
    };
  }
}
