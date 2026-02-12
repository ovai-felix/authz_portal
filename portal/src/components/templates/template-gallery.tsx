"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Template } from "@/lib/api/templates";

const categoryColors: Record<string, string> = {
  Healthcare: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  Government: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  Finance: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  SaaS: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  Security: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  Data: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
  IoT: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  Cloud: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
};

interface TemplateGalleryProps {
  templates: Template[];
  onSelect: (id: string) => void;
}

export function TemplateGallery({ templates, onSelect }: TemplateGalleryProps) {
  if (templates.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-12">
        No templates found
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {templates.map((template) => (
        <Card key={template.id} className="flex flex-col justify-between hover:border-primary/50 transition-colors">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <CardTitle className="text-sm">{template.name}</CardTitle>
              {template.is_official && (
                <Badge variant="default" className="text-[10px] ml-2">Official</Badge>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${categoryColors[template.category] ?? "bg-gray-100 text-gray-800"}`}>
                {template.category}
              </span>
              {template.compliance_frameworks.map((f) => (
                <Badge key={f} variant="outline" className="text-[10px]">{f}</Badge>
              ))}
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-xs text-muted-foreground line-clamp-2">{template.description}</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{template.usage_count} uses</span>
              <Button size="sm" variant="outline" onClick={() => onSelect(template.id)}>
                View
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
