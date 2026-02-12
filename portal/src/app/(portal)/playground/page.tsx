"use client";

import { Suspense, lazy, useEffect } from "react";
import dynamic from "next/dynamic";
import * as Tabs from "@radix-ui/react-tabs";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { EvaluationTester } from "@/components/playground/evaluation-tester";
import { ScenarioList } from "@/components/playground/scenario-list";
import { TemplateSelector } from "@/components/playground/template-selector";
import { ExecutionTrace } from "@/components/playground/execution-trace";
import { ExportPanel } from "@/components/playground/export-panel";
import { ShareSessionDialog } from "@/components/playground/share-session-dialog";
import { TutorialPanel } from "@/components/playground/tutorial-panel";
import { GuidedBuilder } from "@/components/playground/guided-builder";
import { TestSuitePanel } from "@/components/playground/test-suite-panel";
import type { PlaygroundTab } from "@/types/playground";

const PolicyEditor = lazy(
  () => import("@/components/playground/policy-editor")
);

const FlowCanvas = dynamic(
  () =>
    import("@/components/playground/visual-builder/flow-canvas").then(
      (mod) => mod.FlowCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-96 items-center justify-center rounded-md border bg-muted/50">
        Loading visual builder...
      </div>
    ),
  }
);

const tabList: { value: PlaygroundTab; label: string }[] = [
  { value: "editor", label: "Editor" },
  { value: "tester", label: "Tester" },
  { value: "templates", label: "Templates" },
  { value: "trace", label: "Trace" },
  { value: "export", label: "Export" },
  { value: "visual", label: "Visual" },
  { value: "guided" as PlaygroundTab, label: "Guided" },
  { value: "tests" as PlaygroundTab, label: "Tests" },
];

export default function PlaygroundPage() {
  const { activeTab, setActiveTab, sessionId, setSessionId, showTutorial, setShowTutorial } =
    usePlaygroundStore();

  useEffect(() => {
    if (!sessionId) {
      setSessionId(crypto.randomUUID().slice(0, 12));
    }
  }, [sessionId, setSessionId]);

  return (
    <div className="flex h-full flex-col">
      <Tabs.Root
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as PlaygroundTab)}
        className="flex h-full flex-col"
      >
        <div className="flex items-center justify-between border-b px-4">
          <Tabs.List className="flex gap-1 py-1">
            {tabList.map((tab) => (
              <Tabs.Trigger
                key={tab.value}
                value={tab.value}
                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              >
                {tab.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          <div className="flex items-center gap-2">
            {!showTutorial && (
              <button
                onClick={() => setShowTutorial(true)}
                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                Start Tutorial
              </button>
            )}
            <ShareSessionDialog />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {showTutorial && (
            <div className="px-4 pt-4">
              <TutorialPanel />
            </div>
          )}

          <Tabs.Content value="editor" className="h-full p-4">
            <div className="grid h-full grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="min-h-[400px]">
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center rounded-md border bg-muted/50">
                      Loading editor...
                    </div>
                  }
                >
                  <PolicyEditor />
                </Suspense>
              </div>
              <div className="space-y-4">
                <ScenarioList />
              </div>
            </div>
          </Tabs.Content>

          <Tabs.Content value="tester" className="h-full p-4">
            <EvaluationTester />
          </Tabs.Content>

          <Tabs.Content value="templates" className="p-4">
            <TemplateSelector />
          </Tabs.Content>

          <Tabs.Content value="trace" className="h-full p-4">
            <ExecutionTrace />
          </Tabs.Content>

          <Tabs.Content value="export" className="p-4">
            <ExportPanel />
          </Tabs.Content>

          <Tabs.Content value="visual" className="h-full p-4">
            <FlowCanvas />
          </Tabs.Content>

          <Tabs.Content value={"guided" as string} className="p-4">
            <GuidedBuilder />
          </Tabs.Content>

          <Tabs.Content value={"tests" as string} className="p-4">
            <TestSuitePanel />
          </Tabs.Content>
        </div>
      </Tabs.Root>
    </div>
  );
}
