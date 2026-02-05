"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useLoadSession } from "@/lib/hooks/use-playground";
import { usePlaygroundStore } from "@/lib/stores/playground-store";

export default function SharedSessionPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;
  const { data: session, isLoading, error } = useLoadSession(sessionId);
  const loadSession = usePlaygroundStore((s) => s.loadSession);

  useEffect(() => {
    if (session) {
      loadSession({
        sessionId: session.id,
        policyYaml: session.policy_yaml,
        scenarios: session.scenarios,
        results: session.results,
        activeTab: session.active_tab as "editor" | "tester" | "templates" | "trace" | "export" | "visual",
      });
      router.replace("/playground");
    }
  }, [session, loadSession, router]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-muted-foreground">Loading session...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <p className="text-destructive">Session not found or expired.</p>
        <button
          onClick={() => router.push("/playground")}
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          Go to Playground
        </button>
      </div>
    );
  }

  return null;
}
