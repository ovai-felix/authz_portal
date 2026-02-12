import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";
import chalk from "chalk";
import { loadConfig } from "../config";
import { ApiClient } from "../client";

interface TestFile {
  policy_file: string;
  tests: {
    name: string;
    subject_id: string;
    resource: string;
    action: string;
    expected: "allow" | "deny";
    context?: Record<string, string>;
  }[];
}

export function registerTestCommand(program: any) {
  program
    .command("test")
    .description("Run authorization test suites")
    .argument("[file]", "Test file path (default: .authz/tests/*.yaml)")
    .option("--verbose", "Show detailed output per test case")
    .action(async (file: string | undefined, opts: { verbose?: boolean }) => {
      const config = loadConfig();
      const client = new ApiClient(config);

      const testFiles = file
        ? [file]
        : findTestFiles();

      if (testFiles.length === 0) {
        console.log(chalk.yellow("No test files found. Create tests in .authz/tests/"));
        return;
      }

      let totalPassed = 0;
      let totalFailed = 0;

      for (const tf of testFiles) {
        console.log(chalk.bold(`\nRunning: ${tf}`));
        const raw = fs.readFileSync(tf, "utf-8");
        const suite = yaml.load(raw) as TestFile;

        const policyPath = path.resolve(path.dirname(tf), suite.policy_file);
        if (!fs.existsSync(policyPath)) {
          console.log(chalk.red(`  Policy file not found: ${policyPath}`));
          totalFailed += suite.tests.length;
          continue;
        }

        const policyYaml = fs.readFileSync(policyPath, "utf-8");

        try {
          const result: any = await client.post("/authz/v2/test", {
            definition_yaml: policyYaml,
            test_cases: suite.tests,
          });

          for (const r of result.results) {
            if (r.passed) {
              totalPassed++;
              if (opts.verbose) {
                console.log(chalk.green(`  ✓ ${r.name} (${r.duration_ms.toFixed(0)}ms)`));
              }
            } else {
              totalFailed++;
              console.log(chalk.red(`  ✗ ${r.name}: expected ${r.expected}, got ${r.actual}`));
              if (r.error) console.log(chalk.gray(`    ${r.error}`));
            }
          }

          if (!opts.verbose) {
            console.log(
              `  ${chalk.green(`${result.passed} passed`)}, ${chalk.red(`${result.failed} failed`)} (${result.duration_ms.toFixed(0)}ms)`
            );
          }
        } catch (err) {
          console.log(chalk.red(`  Error: ${err}`));
          totalFailed += suite.tests.length;
        }
      }

      console.log();
      console.log(
        chalk.bold(
          `Total: ${chalk.green(`${totalPassed} passed`)}, ${chalk.red(`${totalFailed} failed`)}`
        )
      );

      if (totalFailed > 0) process.exit(1);
    });
}

function findTestFiles(): string[] {
  const testDir = path.join(process.cwd(), ".authz", "tests");
  if (!fs.existsSync(testDir)) return [];

  return fs
    .readdirSync(testDir)
    .filter((f) => f.endsWith(".yaml") || f.endsWith(".yml"))
    .map((f) => path.join(testDir, f));
}
