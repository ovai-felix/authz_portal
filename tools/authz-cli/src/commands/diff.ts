import * as fs from "fs";
import chalk from "chalk";
import { loadConfig } from "../config";
import { ApiClient } from "../client";

export function registerDiffCommand(program: any) {
  program
    .command("diff")
    .description("Compare a local policy file with the deployed version")
    .argument("<file>", "Local policy YAML file")
    .requiredOption("--policy-id <id>", "ID of the deployed policy to compare against")
    .action(async (file: string, opts: { policyId: string }) => {
      if (!fs.existsSync(file)) {
        console.log(chalk.red(`File not found: ${file}`));
        process.exit(1);
      }

      const localYaml = fs.readFileSync(file, "utf-8");
      const config = loadConfig();
      const client = new ApiClient(config);

      try {
        const policy: any = await client.get(`/authz/v2/policies/${opts.policyId}`);
        const remoteYaml: string = policy.definition_yaml ?? "";

        const localLines = localYaml.split("\n");
        const remoteLines = remoteYaml.split("\n");

        let hasDiff = false;
        const maxLines = Math.max(localLines.length, remoteLines.length);

        console.log(chalk.bold(`Comparing local (${file}) vs deployed (${opts.policyId}):`));
        console.log();

        for (let i = 0; i < maxLines; i++) {
          const local = localLines[i] ?? "";
          const remote = remoteLines[i] ?? "";

          if (local !== remote) {
            hasDiff = true;
            if (i < remoteLines.length) {
              console.log(chalk.red(`- ${i + 1}: ${remote}`));
            }
            if (i < localLines.length) {
              console.log(chalk.green(`+ ${i + 1}: ${local}`));
            }
          }
        }

        if (!hasDiff) {
          console.log(chalk.green("No differences found."));
        }
      } catch (err) {
        console.log(chalk.red(`Diff failed: ${err}`));
        process.exit(1);
      }
    });
}
