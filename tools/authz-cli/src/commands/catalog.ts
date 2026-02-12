import chalk from "chalk";
import { loadConfig } from "../config";
import { ApiClient } from "../client";

export function registerCatalogCommand(program: any) {
  const catalog = program
    .command("catalog")
    .description("Browse and manage the policy catalog");

  catalog
    .command("list")
    .description("List catalog entries")
    .option("-d, --domain <domain>", "Filter by domain (internal/external/cross)")
    .action(async (opts: { domain?: string }) => {
      const config = loadConfig();
      const client = new ApiClient(config);

      try {
        const params = opts.domain ? `?domain=${opts.domain}` : "";
        const result: any = await client.get(`/authz/v2/compliance/catalog${params}`);
        const entries = result.data ?? [];

        if (entries.length === 0) {
          console.log(chalk.yellow("No catalog entries found."));
          return;
        }

        console.log(chalk.bold(`Catalog (${entries.length} entries):\n`));
        for (const entry of entries) {
          const domain = chalk.cyan(`[${entry.domain}]`);
          console.log(`  ${entry.policy_urn}`);
          console.log(`    ${domain} ${entry.name}`);
          if (entry.compliance_tags?.length > 0) {
            console.log(`    Tags: ${entry.compliance_tags.join(", ")}`);
          }
          console.log();
        }
      } catch (err) {
        console.log(chalk.red(`Failed to fetch catalog: ${err}`));
        process.exit(1);
      }
    });

  catalog
    .command("conflicts")
    .description("List detected policy conflicts")
    .option("--unresolved", "Show only unresolved conflicts")
    .action(async (opts: { unresolved?: boolean }) => {
      const config = loadConfig();
      const client = new ApiClient(config);

      try {
        const params = opts.unresolved ? "?resolved=false" : "";
        const result: any = await client.get(`/authz/v2/compliance/catalog/conflicts${params}`);
        const conflicts = result.data ?? [];

        if (conflicts.length === 0) {
          console.log(chalk.green("No conflicts found."));
          return;
        }

        console.log(chalk.bold(`Conflicts (${conflicts.length}):\n`));
        for (const c of conflicts) {
          const sevColor =
            c.severity === "critical"
              ? chalk.red
              : c.severity === "high"
              ? chalk.yellow
              : chalk.gray;
          const status = c.resolved ? chalk.green("[resolved]") : chalk.red("[unresolved]");

          console.log(`  ${sevColor(c.conflict_type)} ${status}`);
          console.log(`    A: ${c.policy_a_urn}`);
          console.log(`    B: ${c.policy_b_urn}`);
          console.log();
        }
      } catch (err) {
        console.log(chalk.red(`Failed to fetch conflicts: ${err}`));
        process.exit(1);
      }
    });
}
