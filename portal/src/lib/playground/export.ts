export function yamlToJson(yaml: string): string {
  // Simple YAML to JSON conversion for policy structures
  try {
    // Try parsing as JSON first
    const parsed = JSON.parse(yaml);
    return JSON.stringify(parsed, null, 2);
  } catch {
    // Parse YAML-like structure
    const result: Record<string, unknown> = {};
    const lines = yaml.split("\n");
    let currentSection = "";
    let currentList: Record<string, string>[] = [];
    let currentItem: Record<string, string> = {};

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;

      // Section header
      if (trimmed.endsWith(":") && !trimmed.startsWith("-")) {
        if (currentSection && currentList.length > 0) {
          result[currentSection] = currentList;
        }
        currentSection = trimmed.slice(0, -1);
        currentList = [];
        currentItem = {};
        continue;
      }

      // List item
      if (trimmed.startsWith("- ")) {
        if (Object.keys(currentItem).length > 0) {
          currentList.push(currentItem);
          currentItem = {};
        }
        const kv = trimmed.slice(2);
        const colonIdx = kv.indexOf(":");
        if (colonIdx > -1) {
          const key = kv.slice(0, colonIdx).trim();
          const val = kv.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, "");
          currentItem[key] = val;
        }
        continue;
      }

      // Nested key-value
      const colonIdx = trimmed.indexOf(":");
      if (colonIdx > -1) {
        const key = trimmed.slice(0, colonIdx).trim();
        const val = trimmed.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, "");
        if (val) {
          currentItem[key] = val;
        }
      }
    }

    if (Object.keys(currentItem).length > 0) {
      currentList.push(currentItem);
    }
    if (currentSection && currentList.length > 0) {
      result[currentSection] = currentList;
    }

    return JSON.stringify(result, null, 2);
  }
}

export function yamlToHcl(yaml: string): string {
  const jsonStr = yamlToJson(yaml);
  const data = JSON.parse(jsonStr);
  const lines: string[] = [];

  lines.push('# Terraform HCL Policy Configuration');
  lines.push('# Generated from Authorization Policy YAML\n');

  if (data.permissions) {
    for (const perm of data.permissions as Array<{ resource: string; action: string }>) {
      lines.push(`resource "authz_permission" "${perm.resource}_${perm.action}" {`);
      lines.push(`  resource = "${perm.resource}"`);
      lines.push(`  action   = "${perm.action}"`);
      lines.push("}\n");
    }
  }

  if (data.abac_policies) {
    for (const policy of data.abac_policies as Array<Record<string, unknown>>) {
      const name = String(policy.name || "unnamed").replace(/[^a-zA-Z0-9_]/g, "_");
      lines.push(`resource "authz_abac_policy" "${name}" {`);
      lines.push(`  name             = "${policy.name}"`);
      lines.push(`  priority         = ${policy.priority || 0}`);
      lines.push(`  effect           = "${policy.effect || "allow"}"`);
      lines.push(`  resource_pattern = "${policy.resource_pattern || "*"}"`);
      lines.push(`  action_pattern   = "${policy.action_pattern || "*"}"`);

      if (Array.isArray(policy.conditions)) {
        for (const cond of policy.conditions as Array<Record<string, string>>) {
          lines.push("\n  condition {");
          lines.push(`    attribute_source = "${cond.attribute_source}"`);
          lines.push(`    attribute_key    = "${cond.attribute_key}"`);
          lines.push(`    operator         = "${cond.operator}"`);
          lines.push(`    value            = ${JSON.stringify(cond.value)}`);
          lines.push("  }");
        }
      }

      lines.push("}\n");
    }
  }

  return lines.join("\n");
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
