"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Database, Tag } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import type { RetentionPolicy, DataClassification } from "@/types/compliance";

async function fetchRetentionPolicies(): Promise<{ data: RetentionPolicy[] }> {
  const res = await fetch("/api/authz/v2/compliance/retention-policies");
  if (!res.ok) throw new Error("Failed to fetch retention policies");
  return res.json();
}

async function fetchClassifications(): Promise<{ data: DataClassification[] }> {
  const res = await fetch("/api/authz/v2/compliance/data-classifications");
  if (!res.ok) throw new Error("Failed to fetch classifications");
  return res.json();
}

const classificationColors: Record<string, string> = {
  public: "bg-green-100 text-green-800",
  internal: "bg-blue-100 text-blue-800",
  confidential: "bg-yellow-100 text-yellow-800",
  pii: "bg-orange-100 text-orange-800",
  phi: "bg-red-100 text-red-800",
  pci: "bg-purple-100 text-purple-800",
};

export default function DataGovernancePage() {
  const { data: retentionData, isLoading: retentionLoading } = useQuery({
    queryKey: ["retention-policies"],
    queryFn: fetchRetentionPolicies,
  });
  const { data: classificationData, isLoading: classificationLoading } = useQuery({
    queryKey: ["data-classifications"],
    queryFn: fetchClassifications,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/compliance">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">Data Governance</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Retention Policies
            </CardTitle>
          </CardHeader>
          <CardContent>
            {retentionLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (retentionData?.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No retention policies configured.</p>
            ) : (
              <div className="space-y-3">
                {(retentionData?.data ?? []).map((policy) => (
                  <div key={policy.id} className="flex items-center justify-between p-3 rounded-md border">
                    <div>
                      <p className="font-medium">{policy.entity_type}</p>
                      <p className="text-xs text-muted-foreground">
                        Retain: {policy.retention_days} days
                        {policy.archive_after_days && ` | Archive: ${policy.archive_after_days} days`}
                      </p>
                    </div>
                    <Badge variant="outline">
                      {policy.delete_after_archive ? "Delete after archive" : "Keep"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" />
              Data Classifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {classificationLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (classificationData?.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No data classifications tagged.</p>
            ) : (
              <div className="space-y-3">
                {(classificationData?.data ?? []).map((tag) => (
                  <div key={tag.id} className="flex items-center justify-between p-3 rounded-md border">
                    <div>
                      <p className="font-medium text-sm">{tag.entity_type}: {tag.entity_id.slice(0, 8)}...</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${classificationColors[tag.classification] || ""}`}>
                      {tag.classification.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
