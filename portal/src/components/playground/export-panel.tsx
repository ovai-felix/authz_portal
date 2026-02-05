"use client";

import { useState } from "react";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { yamlToJson, yamlToHcl, downloadFile } from "@/lib/playground/export";

type ExportFormat = "yaml" | "json" | "hcl";

export function ExportPanel() {
  const { policyYaml } = usePlaygroundStore();
  const [format, setFormat] = useState<ExportFormat>("yaml");
  const [copied, setCopied] = useState(false);

  const getExportContent = (): string => {
    switch (format) {
      case "json":
        return yamlToJson(policyYaml);
      case "hcl":
        return yamlToHcl(policyYaml);
      default:
        return policyYaml;
    }
  };

  const getFileExtension = (): string => {
    switch (format) {
      case "json":
        return "json";
      case "hcl":
        return "tf";
      default:
        return "yaml";
    }
  };

  const getMimeType = (): string => {
    switch (format) {
      case "json":
        return "application/json";
      default:
        return "text/plain";
    }
  };

  const content = getExportContent();

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    downloadFile(content, `policy.${getFileExtension()}`, getMimeType());
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Export Policy</h2>
        <p className="text-sm text-muted-foreground">
          Export your policy in different formats.
        </p>
      </div>

      <div className="flex gap-2">
        {(["yaml", "json", "hcl"] as ExportFormat[]).map((f) => (
          <button
            key={f}
            onClick={() => setFormat(f)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              format === f
                ? "bg-primary text-primary-foreground"
                : "border hover:bg-accent"
            }`}
          >
            {f === "hcl" ? "Terraform HCL" : f.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="relative">
        <pre className="max-h-96 overflow-auto rounded-md border bg-muted p-4 font-mono text-sm">
          {content}
        </pre>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleCopy}
          className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          {copied ? "Copied!" : "Copy to Clipboard"}
        </button>
        <button
          onClick={handleDownload}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Download .{getFileExtension()}
        </button>
      </div>
    </div>
  );
}
