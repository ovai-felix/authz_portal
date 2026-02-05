"use client";

import { useRef, useEffect } from "react";
import { useAIChat } from "@/lib/hooks/use-ai-chat";
import { ChatMessageBubble } from "@/components/ai/chat-message";
import { ChatInput } from "@/components/ai/chat-input";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

export function ChatPanel() {
  const { messages, sessionId, isStreaming, error, sendMessage, clearSession } =
    useAIChat();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new content
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <p className="text-lg font-medium text-muted-foreground">
                Start a conversation
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Ask about policies, request generation, or get optimization advice.
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <ChatMessageBubble key={i} message={msg} isStreaming={isStreaming && i === messages.length - 1 && msg.role === "assistant"} />
        ))}

        {isStreaming && messages[messages.length - 1]?.role === "assistant" && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground pl-10">
            <div className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            AI is typing...
          </div>
        )}

        {error && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t p-4">
        <div className="flex items-end gap-2">
          <ChatInput
            onSend={sendMessage}
            disabled={isStreaming}
          />
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              onClick={clearSession}
              title="Clear conversation"
              className="shrink-0"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
        {sessionId && (
          <p className="mt-1 text-xs text-muted-foreground">
            Session: {sessionId.slice(0, 8)}...
          </p>
        )}
      </div>
    </div>
  );
}
