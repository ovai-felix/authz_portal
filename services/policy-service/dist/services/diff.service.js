"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiffService = void 0;
class DiffService {
    diff(fromYaml, toYaml) {
        const structuralChanges = this.structuralDiff(fromYaml, toYaml);
        const textDiff = this.unifiedTextDiff(fromYaml, toYaml);
        const added = structuralChanges.filter((c) => c.type === "added").length;
        const removed = structuralChanges.filter((c) => c.type === "removed").length;
        const changed = structuralChanges.filter((c) => c.type === "changed").length;
        const summary = `${structuralChanges.length} change(s): ${added} added, ${removed} removed, ${changed} modified`;
        return { structural_changes: structuralChanges, text_diff: textDiff, summary };
    }
    structuralDiff(fromYaml, toYaml) {
        const changes = [];
        // Parse YAML-like structure into key-value pairs for comparison
        const fromMap = this.parseToFlatMap(fromYaml);
        const toMap = this.parseToFlatMap(toYaml);
        // Find removed and changed keys
        for (const [key, value] of fromMap.entries()) {
            if (!toMap.has(key)) {
                changes.push({ path: key, type: "removed", old_value: value });
            }
            else if (toMap.get(key) !== value) {
                changes.push({ path: key, type: "changed", old_value: value, new_value: toMap.get(key) });
            }
        }
        // Find added keys
        for (const [key, value] of toMap.entries()) {
            if (!fromMap.has(key)) {
                changes.push({ path: key, type: "added", new_value: value });
            }
        }
        return changes;
    }
    parseToFlatMap(yaml) {
        const map = new Map();
        const lines = yaml.split("\n");
        const pathStack = [];
        let prevIndent = 0;
        for (const line of lines) {
            const trimmed = line.trimEnd();
            if (!trimmed || trimmed.startsWith("#"))
                continue;
            const indent = line.length - line.trimStart().length;
            const content = trimmed.trim();
            // Adjust path stack based on indent
            while (pathStack.length > 0 && indent <= prevIndent && pathStack.length > indent / 2) {
                pathStack.pop();
            }
            const colonIdx = content.indexOf(":");
            if (colonIdx === -1) {
                // List item
                const listItem = content.startsWith("- ") ? content.slice(2) : content;
                const currentPath = pathStack.join(".");
                const existingCount = Array.from(map.keys()).filter((k) => k.startsWith(currentPath + "[")).length;
                map.set(`${currentPath}[${existingCount}]`, listItem);
            }
            else {
                const key = content.slice(0, colonIdx).trim().replace(/^-\s*/, "");
                const value = content.slice(colonIdx + 1).trim();
                if (value) {
                    const fullPath = pathStack.length > 0 ? `${pathStack.join(".")}.${key}` : key;
                    map.set(fullPath, value);
                }
                else {
                    pathStack.push(key);
                }
            }
            prevIndent = indent;
        }
        return map;
    }
    unifiedTextDiff(fromText, toText) {
        const fromLines = fromText.split("\n");
        const toLines = toText.split("\n");
        const diff = [];
        diff.push("--- a/policy.yaml");
        diff.push("+++ b/policy.yaml");
        // Simple line-by-line comparison
        const maxLen = Math.max(fromLines.length, toLines.length);
        let hunkStart = -1;
        let hunkLines = [];
        for (let i = 0; i < maxLen; i++) {
            const fromLine = i < fromLines.length ? fromLines[i] : undefined;
            const toLine = i < toLines.length ? toLines[i] : undefined;
            if (fromLine === toLine) {
                if (hunkLines.length > 0) {
                    hunkLines.push(` ${fromLine ?? ""}`);
                }
            }
            else {
                if (hunkStart === -1) {
                    hunkStart = i;
                    // Add context lines before
                    const contextStart = Math.max(0, i - 3);
                    for (let c = contextStart; c < i; c++) {
                        hunkLines.push(` ${fromLines[c] ?? ""}`);
                    }
                }
                if (fromLine !== undefined) {
                    hunkLines.push(`-${fromLine}`);
                }
                if (toLine !== undefined) {
                    hunkLines.push(`+${toLine}`);
                }
            }
        }
        if (hunkLines.length > 0) {
            diff.push(`@@ -${hunkStart + 1} +${hunkStart + 1} @@`);
            diff.push(...hunkLines);
        }
        return diff.join("\n");
    }
}
exports.DiffService = DiffService;
