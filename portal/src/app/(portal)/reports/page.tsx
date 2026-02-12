"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileBarChart, Plus, Eye } from "lucide-react";

interface Report {
  id: string;
  report_type: string;
  title: string;
  period_start: string;
  period_end: string;
  status: string;
  data?: Record<string, unknown>;
  created_at: string;
}

async function fetchReports(): Promise<{ data: Report[] }> {
  const res = await fetch("/api/authz/v2/audit/reports");
  if (!res.ok) throw new Error("Failed to fetch reports");
  return res.json();
}

async function fetchReport(id: string): Promise<Report> {
  const res = await fetch(`/api/authz/v2/audit/reports/${id}`);
  if (!res.ok) throw new Error("Failed to fetch report");
  return res.json();
}

async function createReport(input: {
  report_type: string;
  title: string;
  period_start: string;
  period_end: string;
}): Promise<Report> {
  const res = await fetch("/api/authz/v2/audit/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("Failed to create report");
  return res.json();
}

const reportTypes = [
  { value: "compliance_summary", label: "Compliance Summary" },
  { value: "decision_analysis", label: "Decision Analysis" },
  { value: "access_review", label: "Access Review" },
  { value: "anomaly_report", label: "Anomaly Report" },
];

const typeColors: Record<string, string> = {
  compliance_summary: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  decision_analysis: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  access_review: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  anomaly_report: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export default function ReportsPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newReport, setNewReport] = useState({
    report_type: "compliance_summary",
    title: "",
    period_start: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
    period_end: new Date().toISOString().slice(0, 10),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: fetchReports,
  });

  const { data: selectedReport } = useQuery({
    queryKey: ["report", selectedId],
    queryFn: () => fetchReport(selectedId!),
    enabled: !!selectedId,
  });

  const createMutation = useMutation({
    mutationFn: createReport,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      setShowCreate(false);
      setNewReport({
        report_type: "compliance_summary",
        title: "",
        period_start: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
        period_end: new Date().toISOString().slice(0, 10),
      });
    },
  });

  const reports = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">
            Generate and view compliance and audit reports
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="mr-2 h-4 w-4" /> Generate Report
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <FileBarChart className="mx-auto h-12 w-12 text-muted-foreground/40" />
          <h3 className="mt-4 text-lg font-semibold">No reports yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate your first report to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {reports.map((report) => (
            <div
              key={report.id}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{report.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      typeColors[report.report_type] ?? "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {report.report_type.replace(/_/g, " ")}
                  </span>
                  <Badge
                    variant={report.status === "completed" ? "default" : "secondary"}
                    className="text-[10px]"
                  >
                    {report.status}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(report.period_start).toLocaleDateString()} —{" "}
                  {new Date(report.period_end).toLocaleDateString()} | Created{" "}
                  {new Date(report.created_at).toLocaleString()}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedId(report.id)}
              >
                <Eye className="mr-1 h-3 w-3" /> View
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Create report dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Report Type</label>
              <select
                value={newReport.report_type}
                onChange={(e) =>
                  setNewReport({ ...newReport, report_type: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                {reportTypes.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Title</label>
              <Input
                value={newReport.title}
                onChange={(e) =>
                  setNewReport({ ...newReport, title: e.target.value })
                }
                placeholder="Q1 2026 Compliance Review"
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Start Date</label>
                <Input
                  type="date"
                  value={newReport.period_start}
                  onChange={(e) =>
                    setNewReport({ ...newReport, period_start: e.target.value })
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium">End Date</label>
                <Input
                  type="date"
                  value={newReport.period_end}
                  onChange={(e) =>
                    setNewReport({ ...newReport, period_end: e.target.value })
                  }
                  className="mt-1"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createMutation.mutate(newReport)}
                disabled={!newReport.title || createMutation.isPending}
              >
                {createMutation.isPending ? "Generating..." : "Generate"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report detail dialog */}
      <Dialog open={!!selectedId} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{selectedReport?.title ?? "Loading..."}</DialogTitle>
          </DialogHeader>
          {selectedReport?.data ? (
            <pre className="rounded-md bg-muted p-4 text-xs overflow-auto max-h-96">
              {JSON.stringify(selectedReport.data, null, 2)}
            </pre>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              Loading report data...
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
