"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface NodeDetailPanelProps {
  node: {
    id: string;
    node_type: string;
    name: string;
    urn?: string | null;
    attributes?: Record<string, unknown>;
    created_at?: string;
  };
  onClose: () => void;
}

export function NodeDetailPanel({ node, onClose }: NodeDetailPanelProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm">Node Details</CardTitle>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <X className="h-3 w-3" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <span className="text-muted-foreground">Name</span>
          <p className="font-medium">{node.name}</p>
        </div>
        <div>
          <span className="text-muted-foreground">Type</span>
          <p><Badge variant="secondary">{node.node_type}</Badge></p>
        </div>
        <div>
          <span className="text-muted-foreground">ID</span>
          <p className="font-mono text-xs truncate">{node.id}</p>
        </div>
        {node.urn && (
          <div>
            <span className="text-muted-foreground">URN</span>
            <p className="font-mono text-xs break-all">{node.urn}</p>
          </div>
        )}
        {node.attributes && Object.keys(node.attributes).length > 0 && (
          <div>
            <span className="text-muted-foreground">Attributes</span>
            <pre className="text-xs bg-muted p-2 rounded mt-1 overflow-auto max-h-32">
              {JSON.stringify(node.attributes, null, 2)}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
