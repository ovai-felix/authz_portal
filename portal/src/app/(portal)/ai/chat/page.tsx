"use client";

import { ChatPanel } from "@/components/ai/chat-panel";

export default function AIChatPage() {
  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <div className="border-b px-4 py-3">
        <h1 className="text-lg font-semibold">Policy Chat Assistant</h1>
        <p className="text-sm text-muted-foreground">
          Build and review authorization policies through conversation.
        </p>
      </div>
      <ChatPanel />
    </div>
  );
}
