"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { fetchTemplates, useTemplate as useTemplateApi } from "@/lib/api/templates";
import { playgroundTemplates } from "@/lib/playground/templates";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

const categoryColors: Record<string, string> = {
  Healthcare: "bg-blue-100 text-blue-800",
  Government: "bg-purple-100 text-purple-800",
  Finance: "bg-amber-100 text-amber-800",
  SaaS: "bg-green-100 text-green-800",
  Security: "bg-red-100 text-red-800",
  Data: "bg-cyan-100 text-cyan-800",
  IoT: "bg-orange-100 text-orange-800",
  Cloud: "bg-indigo-100 text-indigo-800",
};

export function TemplateSelector() {
  const { setPolicyYaml, setScenarios, setActiveTab } = usePlaygroundStore();
  const [search, setSearch] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["playground-templates", search],
    queryFn: () => fetchTemplates({ search: search || undefined }),
    retry: 1,
  });

  const applyTemplate = useMutation({
    mutationFn: (templateId: string) => useTemplateApi(templateId),
    onSuccess: (data) => {
      setPolicyYaml(data.definition_yaml);
      if (data.scenarios?.length > 0) {
        setScenarios(data.scenarios as any[]);
      }
      setActiveTab("editor");
    },
  });

  // Fall back to hardcoded templates if API unavailable
  const handleLoadLocal = (templateId: string) => {
    const template = playgroundTemplates.find((t) => t.id === templateId);
    if (!template) return;
    setPolicyYaml(template.policy_yaml);
    setScenarios(template.scenarios);
    setActiveTab("editor");
  };

  const apiTemplates = data?.data ?? [];
  const useApi = !isError && apiTemplates.length > 0;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Policy Templates</h2>
        <p className="text-sm text-muted-foreground">
          Load a pre-built template with sample policy and test scenarios.
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search templates..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : useApi ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {apiTemplates.map((template: any) => (
            <div
              key={template.id}
              className="flex flex-col justify-between rounded-lg border p-4 transition-colors hover:bg-accent/50"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">{template.name}</h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      categoryColors[template.category] ?? "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {template.category}
                  </span>
                  {template.is_official && (
                    <Badge variant="default" className="text-[10px]">Official</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {template.description}
                </p>
                <div className="flex items-center gap-2">
                  {template.compliance_frameworks?.map((f: string) => (
                    <Badge key={f} variant="outline" className="text-[10px]">{f}</Badge>
                  ))}
                  <span className="text-xs text-muted-foreground">{template.usage_count} uses</span>
                </div>
              </div>
              <button
                onClick={() => applyTemplate.mutate(template.id)}
                disabled={applyTemplate.isPending}
                className="mt-3 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
              >
                {applyTemplate.isPending ? "Loading..." : "Load Template"}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {playgroundTemplates
            .filter(
              (t) =>
                !search ||
                t.name.toLowerCase().includes(search.toLowerCase()) ||
                t.description.toLowerCase().includes(search.toLowerCase())
            )
            .map((template) => (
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
                  <p className="text-sm text-muted-foreground">{template.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {template.scenarios.length} test scenario
                    {template.scenarios.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <button
                  onClick={() => handleLoadLocal(template.id)}
                  className="mt-3 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  Load Template
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
