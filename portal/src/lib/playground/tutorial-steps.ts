export interface TutorialStep {
  id: number;
  title: string;
  description: string;
  instruction: string;
  targetTab: string;
  validation?: (yaml: string) => boolean;
  sampleYaml?: string;
}

export const tutorialSteps: TutorialStep[] = [
  {
    id: 1,
    title: "Understand RBAC",
    description:
      "Role-Based Access Control assigns permissions to roles, then maps users to roles. Let's start with a simple permission set.",
    instruction:
      "In the Editor, define at least two permissions with different resources and actions. The template below shows the basic structure.",
    targetTab: "editor",
    sampleYaml: `# Step 1: Define RBAC permissions
permissions:
  - resource: "documents"
    action: "read"
  - resource: "documents"
    action: "write"
  - resource: "settings"
    action: "read"

abac_policies: []
`,
    validation: (yaml) => {
      const lines = yaml.toLowerCase();
      return lines.includes("permissions:") && lines.includes("resource:") && lines.includes("action:");
    },
  },
  {
    id: 2,
    title: "Add ABAC Conditions",
    description:
      "Attribute-Based Access Control adds conditions like time-of-day, IP ranges, or user attributes. ABAC policies extend RBAC with context-aware rules.",
    instruction:
      "Add an ABAC policy with at least one condition. Conditions specify attribute checks that must be true for the policy to apply.",
    targetTab: "editor",
    sampleYaml: `# Step 2: Add ABAC conditions
permissions:
  - resource: "documents"
    action: "read"
  - resource: "documents"
    action: "write"

abac_policies:
  - name: "Business hours only"
    effect: "allow"
    resources: ["documents"]
    actions: ["write"]
    conditions:
      - attribute: "time.hour"
        operator: "between"
        value: [9, 17]
`,
    validation: (yaml) => {
      const lines = yaml.toLowerCase();
      return lines.includes("abac_policies:") && lines.includes("conditions:");
    },
  },
  {
    id: 3,
    title: "Test with Scenarios",
    description:
      "Scenarios define test cases: a subject, resource, action, and expected outcome. They validate your policy logic before deployment.",
    instruction:
      "Switch to the Tester tab and add at least one test scenario. Define the subject, resource, action, and the expected allow/deny result.",
    targetTab: "tester",
    validation: () => true,
  },
  {
    id: 4,
    title: "View Execution Trace",
    description:
      "The execution trace shows exactly how the authorization engine evaluated your request — which rules matched, in what order, and why the final decision was reached.",
    instruction:
      "Run a simulation, then check the Trace tab to see the step-by-step evaluation. Each step shows the rule, the match result, and the cumulative decision.",
    targetTab: "trace",
    validation: () => true,
  },
  {
    id: 5,
    title: "Deploy Your Policy",
    description:
      "Policies go through a lifecycle: Draft → In Review → Approved → Active. The Export tab lets you save or deploy your policy to the platform.",
    instruction:
      "Go to the Export tab and review the deployment options. You can export as YAML, save as a draft policy, or deploy directly.",
    targetTab: "export",
    validation: () => true,
  },
];
