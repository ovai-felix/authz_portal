import * as fs from "fs";
import chalk from "chalk";
import { loadConfig } from "../config";
import { ApiClient } from "../client";

export function registerDeployCommand(program: any) {
  program
    .command("deploy")
    .description("Deploy a policy YAML file to the platform")
    .argument("<file>", "Policy YAML file to deploy")
    .option("-n, --name <name>", "Policy name (defaults to filename)")
    .option("-d, --description <desc>", "Policy description")
    .option("--activate", "Immediately activate the policy after creation")
    .action(
      async (
        file: string,
        opts: { name?: string; description?: string; activate?: boolean }
      ) => {
        if (!fs.existsSync(file)) {
          console.log(chalk.red(`File not found: ${file}`));
          process.exit(1);
        }

        const policyYaml = fs.readFileSync(file, "utf-8");
        const name = opts.name ?? file.replace(/\.(yaml|yml)$/, "").replace(/.*\//, "");
        const config = loadConfig();
        const client = new ApiClient(config);

        try {
          // Create the policy
          const policy: any = await client.post("/authz/v2/policies", {
            name,
            description: opts.description ?? `Deployed from CLI: ${file}`,
            definition_yaml: policyYaml,
          });

          console.log(chalk.green(`Policy created: ${policy.id}`));
          console.log(`  Name:   ${policy.name}`);
          console.log(`  Status: ${policy.status}`);

          if (opts.activate) {
            // Publish the policy
            await client.post(`/authz/v2/policies/${policy.id}/publish`, {});
            console.log(chalk.green(`  Status: active (published)`));
          }
        } catch (err) {
          console.log(chalk.red(`Deploy failed: ${err}`));
          process.exit(1);
        }
      }
    );
}
