"use client";

import { useCallback, useRef, useEffect, useState } from "react";
import { usePlaygroundStore } from "@/lib/stores/playground-store";

// Lazy-loaded Monaco Editor component
// Requires: npm install @monaco-editor/react
let MonacoEditor: React.ComponentType<{
  height: string;
  language: string;
  value: string;
  onChange?: (value: string | undefined) => void;
  theme?: string;
  options?: Record<string, unknown>;
}> | null = null;

try {
  MonacoEditor = require("@monaco-editor/react").default;
} catch {
  // Monaco not installed; render fallback
}

export default function PolicyEditor() {
  const { policyYaml, setPolicyYaml } = usePlaygroundStore();
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleChange = useCallback(
    (value: string | undefined) => {
      const yaml = value ?? "";
      setPolicyYaml(yaml);

      // Basic YAML validation
      if (yaml.includes("\t")) {
        setValidationError("YAML does not allow tabs. Use spaces for indentation.");
      } else {
        setValidationError(null);
      }
    },
    [setPolicyYaml]
  );

  if (!MonacoEditor) {
    return (
      <div className="flex h-full flex-col gap-2">
        <label className="text-sm font-medium">Policy YAML</label>
        <textarea
          value={policyYaml}
          onChange={(e) => handleChange(e.target.value)}
          className="h-full min-h-[400px] resize-none rounded-md border bg-background p-3 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          spellCheck={false}
        />
        {validationError && (
          <p className="text-xs text-destructive">{validationError}</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">Policy YAML</label>
        {validationError && (
          <span className="text-xs text-destructive">{validationError}</span>
        )}
      </div>
      <div className="flex-1 overflow-hidden rounded-md border">
        <MonacoEditor
          height="100%"
          language="yaml"
          value={policyYaml}
          onChange={handleChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            wordWrap: "on",
            tabSize: 2,
            insertSpaces: true,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
