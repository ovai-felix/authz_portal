import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";

export interface AuthzConfig {
  api_url: string;
  tenant_id: string;
  engine_url?: string;
  token?: string;
}

const CONFIG_DIR = ".authz";
const CONFIG_FILE = "config.yaml";

const defaultConfig: AuthzConfig = {
  api_url: "http://localhost:8000",
  tenant_id: "00000000-0000-0000-0000-000000000001",
};

export function findConfigDir(): string | null {
  let dir = process.cwd();
  while (dir !== path.dirname(dir)) {
    const configPath = path.join(dir, CONFIG_DIR);
    if (fs.existsSync(configPath)) return configPath;
    dir = path.dirname(dir);
  }
  return null;
}

export function loadConfig(): AuthzConfig {
  const configDir = findConfigDir();
  if (!configDir) return defaultConfig;

  const filePath = path.join(configDir, CONFIG_FILE);
  if (!fs.existsSync(filePath)) return defaultConfig;

  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = yaml.load(raw) as Partial<AuthzConfig>;
  return { ...defaultConfig, ...parsed };
}

export function initConfig(dir: string): string {
  const configDir = path.join(dir, CONFIG_DIR);
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  const filePath = path.join(configDir, CONFIG_FILE);
  const content = yaml.dump(defaultConfig, { lineWidth: 120 });
  fs.writeFileSync(filePath, content, "utf-8");

  // Create a .gitignore to exclude sensitive data
  const gitignorePath = path.join(configDir, ".gitignore");
  fs.writeFileSync(gitignorePath, "config.yaml\n", "utf-8");

  return filePath;
}
