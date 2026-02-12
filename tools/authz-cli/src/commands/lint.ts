import * as fs from "fs";
import * as yaml from "js-yaml";
import chalk from "chalk";

interface LintError {
  line: string;
  message: string;
  severity: "error" | "warning";
}

export function registerLintCommand(program: any) {
  program
    .command("lint")
    .description("Lint authorization policy YAML files")
    .argument("<file>", "Policy YAML file to lint")
    .action((file: string) => {
      if (!fs.existsSync(file)) {
        console.log(chalk.red(`File not found: ${file}`));
        process.exit(1);
      }

      const raw = fs.readFileSync(file, "utf-8");
      const errors: LintError[] = [];

      // Parse YAML
      let doc: any;
      try {
        doc = yaml.load(raw);
      } catch (e: any) {
        console.log(chalk.red(`YAML parse error: ${e.message}`));
        process.exit(1);
      }

      if (!doc || typeof doc !== "object") {
        errors.push({ line: "1", message: "Policy must be a YAML object", severity: "error" });
      }

      // Check for permissions section
      if (!doc.permissions || !Array.isArray(doc.permissions)) {
        errors.push({
          line: "root",
          message: "Missing or invalid 'permissions' array",
          severity: "error",
        });
      } else {
        for (let i = 0; i < doc.permissions.length; i++) {
          const perm = doc.permissions[i];
          if (!perm.resource) {
            errors.push({
              line: `permissions[${i}]`,
              message: "Permission missing 'resource' field",
              severity: "error",
            });
          }
          if (!perm.action) {
            errors.push({
              line: `permissions[${i}]`,
              message: "Permission missing 'action' field",
              severity: "error",
            });
          }
        }
      }

      // Check ABAC policies
      if (doc.abac_policies && Array.isArray(doc.abac_policies)) {
        for (let i = 0; i < doc.abac_policies.length; i++) {
          const pol = doc.abac_policies[i];
          if (!pol.name) {
            errors.push({
              line: `abac_policies[${i}]`,
              message: "ABAC policy missing 'name' field",
              severity: "error",
            });
          }
          if (!pol.effect || !["allow", "deny"].includes(pol.effect)) {
            errors.push({
              line: `abac_policies[${i}]`,
              message: "ABAC policy must have 'effect' of 'allow' or 'deny'",
              severity: "error",
            });
          }
          if (!pol.resource_pattern) {
            errors.push({
              line: `abac_policies[${i}]`,
              message: "ABAC policy missing 'resource_pattern'",
              severity: "warning",
            });
          }
          if (!pol.conditions || !Array.isArray(pol.conditions) || pol.conditions.length === 0) {
            errors.push({
              line: `abac_policies[${i}]`,
              message: "ABAC policy should have at least one condition",
              severity: "warning",
            });
          }
          if (pol.priority !== undefined && typeof pol.priority !== "number") {
            errors.push({
              line: `abac_policies[${i}]`,
              message: "'priority' must be a number",
              severity: "error",
            });
          }
        }
      }

      // Report results
      const errCount = errors.filter((e) => e.severity === "error").length;
      const warnCount = errors.filter((e) => e.severity === "warning").length;

      if (errors.length === 0) {
        console.log(chalk.green(`✓ ${file}: No issues found`));
      } else {
        for (const err of errors) {
          const icon = err.severity === "error" ? chalk.red("✗") : chalk.yellow("⚠");
          console.log(`  ${icon} [${err.line}] ${err.message}`);
        }
        console.log();
        console.log(
          `${chalk.red(`${errCount} error(s)`)}, ${chalk.yellow(`${warnCount} warning(s)`)}`
        );
      }

      if (errCount > 0) process.exit(1);
    });
}
