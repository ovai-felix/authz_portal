"use client";

import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { tutorialSteps } from "@/lib/playground/tutorial-steps";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X, ChevronRight, ChevronLeft, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function TutorialPanel() {
  const {
    showTutorial, setShowTutorial,
    tutorialStep, setTutorialStep,
    setActiveTab, policyYaml,
  } = usePlaygroundStore();

  if (!showTutorial) return null;

  const step = tutorialSteps[tutorialStep];
  if (!step) return null;

  const isValid = step.validation ? step.validation(policyYaml) : true;
  const isLast = tutorialStep === tutorialSteps.length - 1;
  const progress = ((tutorialStep + 1) / tutorialSteps.length) * 100;

  const handleNext = () => {
    if (isLast) {
      setShowTutorial(false);
      setTutorialStep(0);
    } else {
      const nextStep = tutorialSteps[tutorialStep + 1];
      setTutorialStep(tutorialStep + 1);
      if (nextStep?.targetTab) {
        setActiveTab(nextStep.targetTab as any);
      }
    }
  };

  const handleBack = () => {
    if (tutorialStep > 0) {
      const prevStep = tutorialSteps[tutorialStep - 1];
      setTutorialStep(tutorialStep - 1);
      if (prevStep?.targetTab) {
        setActiveTab(prevStep.targetTab as any);
      }
    }
  };

  const handleLoadSample = () => {
    if (step.sampleYaml) {
      usePlaygroundStore.getState().setPolicyYaml(step.sampleYaml);
    }
  };

  return (
    <Card className="border-primary/50 bg-primary/5">
      <CardHeader className="flex flex-row items-start justify-between pb-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              Step {step.id} of {tutorialSteps.length}
            </Badge>
            <CardTitle className="text-sm">{step.title}</CardTitle>
          </div>
          <div className="h-1.5 w-48 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowTutorial(false)}>
          <X className="h-3 w-3" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{step.description}</p>
        <p className="text-sm font-medium">{step.instruction}</p>

        {step.sampleYaml && (
          <Button variant="outline" size="sm" onClick={handleLoadSample}>
            Load sample code
          </Button>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleBack}
            disabled={tutorialStep === 0}
          >
            <ChevronLeft className="h-3 w-3 mr-1" /> Back
          </Button>

          <div className="flex items-center gap-2">
            {isValid && <CheckCircle className="h-4 w-4 text-green-500" />}
            <Button size="sm" onClick={handleNext}>
              {isLast ? "Finish" : "Next"} <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
