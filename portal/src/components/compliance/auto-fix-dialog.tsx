"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AutoFixDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fixType: string;
  controlId: string;
  description: string;
  originalYaml: string;
  fixedYaml: string;
  onConfirm: () => void;
  isLoading?: boolean;
}

export function AutoFixDialog({
  open,
  onOpenChange,
  fixType,
  controlId,
  description,
  originalYaml,
  fixedYaml,
  onConfirm,
  isLoading,
}: AutoFixDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Apply Auto-Fix: {fixType}</DialogTitle>
          <DialogDescription>
            This will apply the following fix for control <Badge variant="outline">{controlId}</Badge>
          </DialogDescription>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">{description}</p>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <h4 className="text-sm font-medium mb-2 text-red-500">Before</h4>
            <pre className="text-xs bg-muted p-3 rounded-md overflow-x-auto max-h-64 overflow-y-auto">
              {originalYaml}
            </pre>
          </div>
          <div>
            <h4 className="text-sm font-medium mb-2 text-green-500">After</h4>
            <pre className="text-xs bg-muted p-3 rounded-md overflow-x-auto max-h-64 overflow-y-auto">
              {fixedYaml}
            </pre>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={isLoading}>
            {isLoading ? "Applying..." : "Apply Fix"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
