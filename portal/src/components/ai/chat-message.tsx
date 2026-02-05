"use client";

import type { ChatMessage } from "@/types/ai";
import { PolicySuggestionCard } from "@/components/ai/policy-suggestion-card";
import { cn } from "@/lib/utils";
import { User, Bot } from "lucide-react";

interface ChatMessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
}

const YAML_START = "<!-- POLICY_YAML_START -->";
const YAML_END = "<!-- POLICY_YAML_END -->";

function extractYamlBlocks(content: string): { text: string; yamls: string[] } {
  const yamls: string[] = [];
  let text = content;

  let startIdx = text.indexOf(YAML_START);
  while (startIdx !== -1) {
    const endIdx = text.indexOf(YAML_END, startIdx);
    if (endIdx === -1) break;

    const block = text.slice(startIdx + YAML_START.length, endIdx).trim();
    // Extract YAML from code fences
    const yamlMatch = block.match(/```yaml\s*\n([\s\S]*?)```/);
    if (yamlMatch) {
      yamls.push(yamlMatch[1].trim());
    }

    text = text.slice(0, startIdx) + text.slice(endIdx + YAML_END.length);
    startIdx = text.indexOf(YAML_START);
  }

  return { text: text.trim(), yamls };
}

export function ChatMessageBubble({ message, isStreaming }: ChatMessageBubbleProps) {
  const isUser = message.role === "user";
  const { text, yamls } = isUser
    ? { text: message.content, yamls: [] }
    : extractYamlBlocks(message.content);

  return (
    <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
          isUser ? "bg-primary text-primary-foreground" : "bg-muted"
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      <div className={cn("max-w-[80%] space-y-3", isUser && "text-right")}>
        <div
          className={cn(
            "inline-block rounded-lg px-4 py-2 text-sm",
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-muted"
          )}
        >
          <div className="whitespace-pre-wrap">{text || (isStreaming ? "" : message.content)}</div>
        </div>

        {yamls.map((yamlContent, i) => (
          <PolicySuggestionCard key={i} yaml={yamlContent} confidence={null} />
        ))}
      </div>
    </div>
  );
}
