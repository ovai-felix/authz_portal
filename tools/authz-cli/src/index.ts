#!/usr/bin/env node

import { Command } from "commander";
import { registerInitCommand } from "./commands/init";
import { registerTestCommand } from "./commands/test";
import { registerLintCommand } from "./commands/lint";
import { registerSimulateCommand } from "./commands/simulate";
import { registerDeployCommand } from "./commands/deploy";
import { registerDiffCommand } from "./commands/diff";
import { registerCatalogCommand } from "./commands/catalog";
import { registerMigrateCommand } from "./commands/migrate";

const program = new Command();

program
  .name("authz")
  .description("CLI for the ID.me Authorization Platform")
  .version("0.1.0");

registerInitCommand(program);
registerTestCommand(program);
registerLintCommand(program);
registerSimulateCommand(program);
registerDeployCommand(program);
registerDiffCommand(program);
registerCatalogCommand(program);
registerMigrateCommand(program);

program.parse();
