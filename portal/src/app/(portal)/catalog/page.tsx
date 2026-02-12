"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CatalogTable } from "@/components/catalog/catalog-table";
import { ConflictList } from "@/components/catalog/conflict-list";

async function fetchCatalog(domain?: string) {
  const params = new URLSearchParams();
  if (domain) params.set("domain", domain);
  params.set("size", "50");
  const res = await fetch(`/api/authz/v2/compliance/catalog?${params}`);
  if (!res.ok) throw new Error("Failed to fetch catalog");
  return res.json();
}

async function fetchConflicts() {
  const res = await fetch(`/api/authz/v2/compliance/conflicts?resolved=false`);
  if (!res.ok) throw new Error("Failed to fetch conflicts");
  return res.json();
}

export default function CatalogPage() {
  const queryClient = useQueryClient();

  const { data: catalogData, isLoading } = useQuery({
    queryKey: ["catalog"],
    queryFn: () => fetchCatalog(),
  });

  const { data: conflictsData } = useQuery({
    queryKey: ["conflicts"],
    queryFn: fetchConflicts,
  });

  const detectMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/authz/v2/compliance/conflicts/detect`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to detect conflicts");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conflicts"] }),
  });

  const catalog = catalogData?.data ?? [];
  const conflicts = conflictsData?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Policy Catalog</h1>
          <p className="text-muted-foreground">
            Browse registered policies and detect conflicts
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => detectMutation.mutate()}
          disabled={detectMutation.isPending}
        >
          Detect Conflicts
        </Button>
      </div>

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">
            Catalog ({catalog.length})
          </TabsTrigger>
          <TabsTrigger value="conflicts">
            Conflicts
            {conflicts.length > 0 && (
              <Badge variant="destructive" className="ml-2 text-xs">
                {conflicts.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalog">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <CatalogTable data={catalog} />
          )}
        </TabsContent>

        <TabsContent value="conflicts">
          <ConflictList conflicts={conflicts} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
