import chalk from "chalk";
import { loadConfig } from "../config";
import { ApiClient } from "../client";

export function registerMigrateCommand(program: any) {
  const migrate = program
    .command("migrate")
    .description("Migrate existing policies to graph model and catalog");

  migrate
    .command("run")
    .description("Run the full migration: policies → graph nodes/edges + catalog entries")
    .option("--dry-run", "Preview what would be migrated without making changes")
    .action(async (opts: { dryRun?: boolean }) => {
      const config = loadConfig();
      const client = new ApiClient(config);

      if (opts.dryRun) {
        console.log(chalk.yellow("DRY RUN — no changes will be made\n"));
      }

      try {
        // List active policies
        const policies: any = await client.get("/authz/v2/policies?status=active&size=100");
        const policyList = policies.data ?? [];

        if (policyList.length === 0) {
          console.log(chalk.yellow("No active policies found to migrate."));
          return;
        }

        console.log(chalk.bold(`Found ${policyList.length} active policies to migrate:\n`));

        for (const p of policyList) {
          console.log(`  ${chalk.cyan(p.id)} ${p.name}`);
          if (p.urn) console.log(`    URN: ${p.urn}`);
        }

        if (opts.dryRun) {
          console.log(chalk.yellow("\nDry run complete. Re-run without --dry-run to apply."));
          return;
        }

        console.log(chalk.bold("\nMigrating...\n"));

        // Call the migration endpoint
        const result: any = await client.post("/authz/v2/policies/migrate", {});

        console.log(chalk.green("Migration complete:"));
        console.log(`  Policies processed:    ${result.policies_processed}`);
        console.log(`  Graph nodes created:   ${result.graph_nodes_created}`);
        console.log(`  Graph edges created:   ${result.graph_edges_created}`);
        console.log(`  Catalog entries:       ${result.catalog_entries_created}`);

        if (result.errors?.length > 0) {
          console.log(chalk.yellow(`\n  Errors (${result.errors.length}):`));
          for (const err of result.errors) {
            console.log(chalk.red(`    ${err}`));
          }
        }
      } catch (err) {
        console.log(chalk.red(`Migration failed: ${err}`));
        process.exit(1);
      }
    });

  migrate
    .command("status")
    .description("Check migration status: how many policies are in the graph and catalog")
    .action(async () => {
      const config = loadConfig();
      const client = new ApiClient(config);

      try {
        const [policies, graphNodes, catalog]: [any, any, any] = await Promise.all([
          client.get("/authz/v2/policies?status=active&size=1"),
          client.get("/authz/v2/graph/nodes?size=1"),
          client.get("/authz/v2/compliance/catalog?size=1"),
        ]);

        const policyCount = policies.total ?? policies.data?.length ?? 0;
        const nodeCount = graphNodes.total ?? graphNodes.data?.length ?? 0;
        const catalogCount = catalog.total ?? catalog.data?.length ?? 0;

        console.log(chalk.bold("Migration Status:\n"));
        console.log(`  Active Policies:  ${policyCount}`);
        console.log(`  Graph Nodes:      ${nodeCount}`);
        console.log(`  Catalog Entries:  ${catalogCount}`);

        if (policyCount > 0 && catalogCount === 0) {
          console.log(chalk.yellow("\n  ⚠ Policies exist but catalog is empty. Run 'authz migrate run' to migrate."));
        } else if (catalogCount >= policyCount) {
          console.log(chalk.green("\n  ✓ All policies appear to be migrated."));
        }
      } catch (err) {
        console.log(chalk.red(`Status check failed: ${err}`));
        process.exit(1);
      }
    });
}
