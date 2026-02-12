"use client";

import { create } from "zustand";
import type {
  PlaygroundScenario,
  SimulationResult,
  PlaygroundTab,
} from "@/types/playground";

interface PlaygroundState {
  // Session
  sessionId: string;
  isDirty: boolean;

  // Editor
  policyYaml: string;
  setPolicyYaml: (yaml: string) => void;

  // Scenarios
  scenarios: PlaygroundScenario[];
  addScenario: (scenario: PlaygroundScenario) => void;
  removeScenario: (index: number) => void;
  updateScenario: (index: number, scenario: PlaygroundScenario) => void;
  setScenarios: (scenarios: PlaygroundScenario[]) => void;

  // Results
  results: SimulationResult[];
  setResults: (results: SimulationResult[]) => void;
  selectedResultIndex: number | null;
  setSelectedResultIndex: (index: number | null) => void;

  // Tutorial
  tutorialStep: number;
  showTutorial: boolean;
  setTutorialStep: (step: number) => void;
  setShowTutorial: (show: boolean) => void;

  // UI
  activeTab: PlaygroundTab;
  setActiveTab: (tab: PlaygroundTab) => void;

  // Session management
  setSessionId: (id: string) => void;
  setIsDirty: (dirty: boolean) => void;

  // Reset
  reset: () => void;
  loadSession: (data: {
    sessionId: string;
    policyYaml: string;
    scenarios: PlaygroundScenario[];
    results?: SimulationResult[];
    activeTab?: PlaygroundTab;
  }) => void;
}

const defaultYaml = `# Authorization Policy
# Define permissions and ABAC policies below

permissions:
  - resource: "documents"
    action: "read"
  - resource: "documents"
    action: "write"

abac_policies: []
`;

export const usePlaygroundStore = create<PlaygroundState>((set) => ({
  sessionId: "",
  isDirty: false,
  policyYaml: defaultYaml,
  scenarios: [],
  results: [],
  selectedResultIndex: null,
  tutorialStep: 0,
  showTutorial: false,
  activeTab: "editor",

  setPolicyYaml: (yaml) => set({ policyYaml: yaml, isDirty: true }),

  addScenario: (scenario) =>
    set((state) => ({
      scenarios: [...state.scenarios, scenario],
      isDirty: true,
    })),

  removeScenario: (index) =>
    set((state) => ({
      scenarios: state.scenarios.filter((_, i) => i !== index),
      isDirty: true,
    })),

  updateScenario: (index, scenario) =>
    set((state) => ({
      scenarios: state.scenarios.map((s, i) => (i === index ? scenario : s)),
      isDirty: true,
    })),

  setScenarios: (scenarios) => set({ scenarios, isDirty: true }),

  setResults: (results) => set({ results }),

  setSelectedResultIndex: (index) => set({ selectedResultIndex: index }),

  setTutorialStep: (step) => set({ tutorialStep: step }),
  setShowTutorial: (show) => set({ showTutorial: show }),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setSessionId: (id) => set({ sessionId: id }),

  setIsDirty: (dirty) => set({ isDirty: dirty }),

  reset: () =>
    set({
      sessionId: "",
      isDirty: false,
      policyYaml: defaultYaml,
      scenarios: [],
      results: [],
      selectedResultIndex: null,
      activeTab: "editor",
      tutorialStep: 0,
      showTutorial: false,
    }),

  loadSession: (data) =>
    set({
      sessionId: data.sessionId,
      policyYaml: data.policyYaml,
      scenarios: data.scenarios,
      results: data.results ?? [],
      activeTab: (data.activeTab as PlaygroundTab) ?? "editor",
      isDirty: false,
    }),
}));
