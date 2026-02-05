"use client";

import { useState } from "react";
import type { GenerateRequest } from "@/types/ai";
import { POLICY_TYPES } from "@/lib/constants";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Wand2 } from "lucide-react";

interface GeneratePolicyFormProps {
  onSubmit: (input: GenerateRequest) => void;
  isLoading: boolean;
}

export function GeneratePolicyForm({ onSubmit, isLoading }: GeneratePolicyFormProps) {
  const [description, setDescription] = useState("");
  const [policyType, setPolicyType] = useState<string>("access");
  const [constraints, setConstraints] = useState("");
  const [includeContext, setIncludeContext] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim().length < 10) return;

    onSubmit({
      description: description.trim(),
      policy_type: policyType as GenerateRequest["policy_type"],
      constraints: constraints.trim() || undefined,
      include_context: includeContext,
    });
  };

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle>Policy Description</CardTitle>
          <CardDescription>
            Describe what the policy should do in plain language.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Allow developers to read and list all project resources, but deny access to production secrets..."
              rows={5}
              required
              minLength={10}
            />
            <p className="text-xs text-muted-foreground">
              Minimum 10 characters. Be specific about subjects, resources, and actions.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="policyType">Policy Type</Label>
            <Select value={policyType} onValueChange={setPolicyType}>
              <SelectTrigger id="policyType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {POLICY_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="constraints">Additional Constraints (optional)</Label>
            <Textarea
              id="constraints"
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder="e.g., Must restrict access to business hours only, require MFA for admin actions..."
              rows={3}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="includeContext">Include existing policies as context</Label>
              <p className="text-xs text-muted-foreground">
                Helps the AI understand your existing policy landscape.
              </p>
            </div>
            <Switch
              id="includeContext"
              checked={includeContext}
              onCheckedChange={setIncludeContext}
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button
            type="submit"
            disabled={isLoading || description.trim().length < 10}
            className="w-full"
          >
            <Wand2 className="mr-2 h-4 w-4" />
            {isLoading ? "Generating..." : "Generate Policy"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
