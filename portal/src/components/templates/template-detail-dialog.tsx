"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchTemplate, useTemplate as useTemplateApi } from "@/lib/api/templates";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { useRouter } from "next/navigation";

interface TemplateDetailDialogProps {
  templateId: string;
  open: boolean;
  onClose: () => void;
}

export function TemplateDetailDialog({ templateId, open, onClose }: TemplateDetailDialogProps) {
  const router = useRouter();
  const { setPolicyYaml, setScenarios, setActiveTab } = usePlaygroundStore();

  const { data: template, isLoading } = useQuery({
    queryKey: ["template", templateId],
    queryFn: () => fetchTemplate(templateId),
    enabled: open,
  });

  const useMutation2 = useMutation({
    mutationFn: () => useTemplateApi(templateId),
    onSuccess: (data) => {
      setPolicyYaml(data.definition_yaml);
      if (data.scenarios?.length > 0) {
        setScenarios(data.scenarios as any[]);
      }
      setActiveTab("editor");
      onClose();
      router.push("/playground");
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>{template?.name ?? "Loading..."}</DialogTitle>
        </DialogHeader>

        {isLoading || !template ? (
          <div className="py-8 text-center text-muted-foreground">Loading template details...</div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{template.description}</p>

            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">{template.category}</Badge>
              {template.industry && <Badge variant="outline">{template.industry}</Badge>}
              {template.compliance_frameworks.map((f) => (
                <Badge key={f} variant="outline">{f}</Badge>
              ))}
            </div>

            <div>
              <h4 className="text-sm font-medium mb-2">Policy Definition</h4>
              <pre className="text-xs bg-muted p-3 rounded-md overflow-auto max-h-64">
                {template.definition_yaml}
              </pre>
            </div>

            {template.scenarios.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">
                  Test Scenarios ({template.scenarios.length})
                </h4>
                <div className="space-y-1">
                  {template.scenarios.map((s: any, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded border text-xs">
                      <span>{s.name}</span>
                      <Badge variant={s.expected === "allow" ? "default" : "destructive"} className="text-[10px]">
                        {s.expected}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              <Button onClick={() => useMutation2.mutate()} disabled={useMutation2.isPending}>
                Use in Playground
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
