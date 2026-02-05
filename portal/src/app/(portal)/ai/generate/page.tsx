"use client";

import { useState } from "react";
import { useAIGenerate } from "@/lib/hooks/use-ai-generate";
import { GeneratePolicyForm } from "@/components/ai/generate-policy-form";
import { PolicySuggestionCard } from "@/components/ai/policy-suggestion-card";
import { AiCostBadge } from "@/components/ai/ai-cost-badge";
import type { GenerateRequest } from "@/types/ai";

export default function AIGeneratePage() {
  const generateMutation = useAIGenerate();

  const handleGenerate = (input: GenerateRequest) => {
    generateMutation.mutate(input);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Generate Policy</h1>
        <p className="text-muted-foreground mt-1">
          Describe what you need in plain language and get a YAML policy definition.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Input Form */}
        <div>
          <GeneratePolicyForm
            onSubmit={handleGenerate}
            isLoading={generateMutation.isPending}
          />
          {generateMutation.isError && (
            <div className="mt-4 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              {generateMutation.error.message}
            </div>
          )}
        </div>

        {/* Right: Generated Result */}
        <div>
          {generateMutation.data && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Generated Policy</h2>
                <AiCostBadge usage={generateMutation.data.usage} />
              </div>
              <PolicySuggestionCard
                yaml={generateMutation.data.definition_yaml}
                confidence={generateMutation.data.confidence}
                explanation={generateMutation.data.explanation}
                issues={generateMutation.data.issues}
              />
            </div>
          )}

          {!generateMutation.data && !generateMutation.isPending && (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed">
              <p className="text-sm text-muted-foreground">
                Generated policy will appear here
              </p>
            </div>
          )}

          {generateMutation.isPending && (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                Generating policy...
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
