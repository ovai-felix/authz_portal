"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import { usePlaygroundStore } from "@/lib/stores/playground-store";

interface Permission {
  resource: string;
  action: string;
}

interface Condition {
  attribute: string;
  operator: string;
  value: string;
}

interface ABACRule {
  name: string;
  effect: "allow" | "deny";
  resources: string[];
  actions: string[];
  conditions: Condition[];
}

export function GuidedBuilder() {
  const { setPolicyYaml, setActiveTab } = usePlaygroundStore();
  const [step, setStep] = useState(1);
  const [policyName, setPolicyName] = useState("");
  const [policyType, setPolicyType] = useState<string>("access");
  const [permissions, setPermissions] = useState<Permission[]>([{ resource: "", action: "" }]);
  const [abacRules, setAbacRules] = useState<ABACRule[]>([]);

  const addPermission = () => setPermissions([...permissions, { resource: "", action: "" }]);
  const removePermission = (i: number) => setPermissions(permissions.filter((_, idx) => idx !== i));
  const updatePermission = (i: number, field: keyof Permission, value: string) => {
    const updated = [...permissions];
    updated[i] = { ...updated[i], [field]: value };
    setPermissions(updated);
  };

  const addAbacRule = () => {
    setAbacRules([...abacRules, {
      name: "", effect: "allow", resources: [], actions: [],
      conditions: [{ attribute: "", operator: "equals", value: "" }],
    }]);
  };

  const generateYaml = () => {
    const validPerms = permissions.filter((p) => p.resource && p.action);
    let yaml = `# ${policyName || "Untitled Policy"}\n# Type: ${policyType}\n\n`;
    yaml += `permissions:\n`;
    for (const p of validPerms) {
      yaml += `  - resource: "${p.resource}"\n    action: "${p.action}"\n`;
    }
    yaml += `\nabac_policies:\n`;
    if (abacRules.length === 0) {
      yaml += `  []\n`;
    } else {
      for (const rule of abacRules) {
        yaml += `  - name: "${rule.name}"\n`;
        yaml += `    effect: "${rule.effect}"\n`;
        yaml += `    resources: [${rule.resources.map((r) => `"${r}"`).join(", ")}]\n`;
        yaml += `    actions: [${rule.actions.map((a) => `"${a}"`).join(", ")}]\n`;
        if (rule.conditions.length > 0) {
          yaml += `    conditions:\n`;
          for (const c of rule.conditions) {
            yaml += `      - attribute: "${c.attribute}"\n`;
            yaml += `        operator: "${c.operator}"\n`;
            yaml += `        value: "${c.value}"\n`;
          }
        }
      }
    }
    return yaml;
  };

  const handleFinish = () => {
    setPolicyYaml(generateYaml());
    setActiveTab("editor");
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-lg font-semibold">Guided Policy Builder</h2>
        <p className="text-sm text-muted-foreground">
          Create a policy step-by-step without writing YAML directly.
        </p>
      </div>

      <div className="flex gap-2 mb-4">
        {[1, 2, 3].map((s) => (
          <Badge key={s} variant={step >= s ? "default" : "outline"} className="cursor-pointer" onClick={() => setStep(s)}>
            {s === 1 ? "Basics" : s === 2 ? "Permissions" : "Conditions"}
          </Badge>
        ))}
      </div>

      {step === 1 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Policy Basics</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Policy Name</Label>
              <Input value={policyName} onChange={(e) => setPolicyName(e.target.value)} placeholder="e.g., Document Access Policy" />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={policyType} onValueChange={setPolicyType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="access">Access</SelectItem>
                  <SelectItem value="approval">Approval</SelectItem>
                  <SelectItem value="constraint">Constraint</SelectItem>
                  <SelectItem value="delegation">Delegation</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={() => setStep(2)}>Next: Permissions</Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Permissions</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {permissions.map((p, i) => (
              <div key={i} className="flex gap-2 items-end">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Resource</Label>
                  <Input value={p.resource} onChange={(e) => updatePermission(i, "resource", e.target.value)} placeholder="documents" />
                </div>
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Action</Label>
                  <Input value={p.action} onChange={(e) => updatePermission(i, "action", e.target.value)} placeholder="read" />
                </div>
                <Button variant="ghost" size="icon" onClick={() => removePermission(i)} disabled={permissions.length <= 1}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addPermission}>
              <Plus className="h-3 w-3 mr-1" /> Add Permission
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={() => setStep(3)}>Next: Conditions</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">ABAC Conditions (Optional)</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {abacRules.length === 0 ? (
              <p className="text-sm text-muted-foreground">No conditions yet. Add one or skip to finish.</p>
            ) : (
              abacRules.map((rule, i) => (
                <div key={i} className="border rounded p-3 space-y-2">
                  <Input value={rule.name} onChange={(e) => {
                    const updated = [...abacRules];
                    updated[i] = { ...updated[i], name: e.target.value };
                    setAbacRules(updated);
                  }} placeholder="Rule name" />
                </div>
              ))
            )}
            <Button variant="outline" size="sm" onClick={addAbacRule}>
              <Plus className="h-3 w-3 mr-1" /> Add ABAC Rule
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
              <Button onClick={handleFinish}>Generate Policy</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
