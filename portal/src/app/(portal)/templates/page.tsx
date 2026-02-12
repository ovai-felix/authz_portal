"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TemplateGallery } from "@/components/templates/template-gallery";
import { TemplateDetailDialog } from "@/components/templates/template-detail-dialog";
import { fetchTemplates, useTemplate as useTemplateApi, Template } from "@/lib/api/templates";
import { Search } from "lucide-react";

export default function TemplatesPage() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["templates", search],
    queryFn: () => fetchTemplates({ search: search || undefined }),
  });

  const templates: Template[] = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Template Library</h1>
        <p className="text-muted-foreground">
          Browse and use pre-built authorization policy templates
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search templates..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : (
        <TemplateGallery templates={templates} onSelect={setSelectedId} />
      )}

      {selectedId && (
        <TemplateDetailDialog
          templateId={selectedId}
          open={!!selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
