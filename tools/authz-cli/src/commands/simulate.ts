import * as fs from "fs";
import chalk from "chalk";
import { loadConfig } from "../config";
import { ApiClient } from "../client";

export function registerSimulateCommand(program: any) {
  program
    .command("simulate")
    .description("Simulate an authorization check against a policy file")
    .requiredOption("-p, --policy <file>", "Policy YAML file")
    .requiredOption("-s, --subject <id>", "Subject ID")
    .requiredOption("-r, --resource <resource>", "Resource name")
    .requiredOption("-a, --action <action>", "Action name")
    .option("-c, --context <json>", "Additional context as JSON", "{}")
    .action(
      async (opts: {
        policy: string;
        subject: string;
        resource: string;
        action: string;
        context: string;
      }) => {
        if (!fs.existsSync(opts.policy)) {
          console.log(chalk.red(`Policy file not found: ${opts.policy}`));
          process.exit(1);
        }

        const policyYaml = fs.readFileSync(opts.policy, "utf-8");
        let context: Record<string, string>;
        try {
          context = JSON.parse(opts.context);
        } catch {
          console.log(chalk.red("Invalid JSON for --context"));
          process.exit(1);
          return;
        }

        const config = loadConfig();
        const client = new ApiClient(config);

        try {
          const result: any = await client.post("/authz/v2/policies/simulate", {
            policy_yaml: policyYaml,
            scenarios: [
              {
                name: "cli-simulation",
                subject_id: opts.subject,
                resource: opts.resource,
                action: opts.action,
                context,
              },
            ],
          });

          const sim = result.results?.[0];
          if (!sim) {
            console.log(chalk.yellow("No simulation result returned"));
            return;
          }

          const decision = sim.allowed ? chalk.green("ALLOW") : chalk.red("DENY");
          console.log(`Decision: ${decision}`);
          console.log(`  Subject:  ${opts.subject}`);
          console.log(`  Resource: ${opts.resource}`);
          console.log(`  Action:   ${opts.action}`);

          if (sim.matched_policies?.length > 0) {
            console.log(`  Matched:  ${sim.matched_policies.join(", ")}`);
          }
          if (sim.evaluation_ms !== undefined) {
            console.log(`  Time:     ${sim.evaluation_ms.toFixed(1)}ms`);
          }
        } catch (err) {
          console.log(chalk.red(`Simulation failed: ${err}`));
          process.exit(1);
        }
      }
    );
}
