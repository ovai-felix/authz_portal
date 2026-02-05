"use client";

import { usePlaygroundStore } from "@/lib/stores/playground-store";

export default function PlaygroundLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <SessionInfoBar />
      <div className="flex-1 overflow-hidden">{children}</div>
    </div>
  );
}

function SessionInfoBar() {
  const { sessionId, isDirty } = usePlaygroundStore();

  return (
    <div className="flex h-10 items-center gap-4 border-b bg-muted/50 px-4 text-sm">
      <span className="font-medium">Policy Playground</span>
      {sessionId && (
        <span className="text-muted-foreground">
          Session: {sessionId.slice(0, 8)}...
        </span>
      )}
      {isDirty && (
        <span className="rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-800">
          Unsaved changes
        </span>
      )}
    </div>
  );
}
