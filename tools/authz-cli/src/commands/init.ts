import { initConfig } from "../config";
import chalk from "chalk";

export function registerInitCommand(program: any) {
  program
    .command("init")
    .description("Initialize an .authz directory with default config")
    .action(() => {
      const filePath = initConfig(process.cwd());
      console.log(chalk.green("Initialized .authz configuration at:"));
      console.log(`  ${filePath}`);
      console.log();
      console.log("Edit the config.yaml to set your API URL and tenant ID.");
    });
}
