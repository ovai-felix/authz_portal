"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, Plus } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { AuditDocument } from "@/types/compliance";
import type { PaginatedResponse } from "@/types/pagination";

async function fetchDocuments(): Promise<PaginatedResponse<AuditDocument>> {
  const res = await fetch("/api/authz/v2/compliance/documents?size=50");
  if (!res.ok) throw new Error("Failed to fetch documents");
  return res.json();
}

export default function ComplianceDocumentsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["compliance-documents"],
    queryFn: fetchDocuments,
  });
  const queryClient = useQueryClient();

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/authz/v2/compliance/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Compliance Report - ${new Date().toLocaleDateString()}`,
          document_type: "compliance_summary",
        }),
      });
      if (!res.ok) throw new Error("Failed to generate document");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["compliance-documents"] });
    },
  });

  const documents = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/compliance">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Audit Documents</h1>
        </div>
        <Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
          <Plus className="mr-2 h-4 w-4" />
          {generateMutation.isPending ? "Generating..." : "Generate Report"}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No audit documents generated yet. Click "Generate Report" to create one.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc.document_type} {doc.framework_code && `- ${doc.framework_code}`}
                    </p>
                  </div>
                </div>
                <span className="text-sm text-muted-foreground">
                  {new Date(doc.created_at).toLocaleString()}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
