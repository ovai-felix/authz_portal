"use client";

import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { playgroundTemplates } from "@/lib/playground/templates";

const categoryColors: Record<string, string> = {
  Healthcare: "bg-blue-100 text-blue-800",
  Government: "bg-purple-100 text-purple-800",
  Finance: "bg-amber-100 text-amber-800",
  SaaS: "bg-green-100 text-green-800",
};

export function TemplateSelector() {
  const { setPolicyYaml, setScenarios, setActiveTab } = usePlaygroundStore();

  const handleLoad = (templateId: string) => {
    const template = playgroundTemplates.find((t) => t.id === templateId);
    if (!template) return;

    setPolicyYaml(template.policy_yaml);
    setScenarios(template.scenarios);
    setActiveTab("editor");
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Policy Templates</h2>
        <p className="text-sm text-muted-foreground">
          Load a pre-built template with sample policy and test scenarios.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {playgroundTemplates.map((template) => (
          <div
            key={template.id}
            className="flex flex-col justify-between rounded-lg border p-4 transition-colors hover:bg-accent/50"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{template.name}</h3>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    categoryColors[template.category] ?? "bg-gray-100 text-gray-800"
                  }`}
                >
                  {template.category}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {template.description}
              </p>
              <p className="text-xs text-muted-foreground">
                {template.scenarios.length} test scenario
                {template.scenarios.length !== 1 ? "s" : ""}
              </p>
            </div>
            <button
              onClick={() => handleLoad(template.id)}
              className="mt-3 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              Load Template
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
