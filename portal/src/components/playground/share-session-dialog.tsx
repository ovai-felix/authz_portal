"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { usePlaygroundStore } from "@/lib/stores/playground-store";
import { useSaveSession } from "@/lib/hooks/use-playground";

const expiryOptions = [
  { label: "1 hour", value: "1h" },
  { label: "24 hours", value: "24h" },
  { label: "7 days", value: "7d" },
  { label: "30 days", value: "30d" },
];

export function ShareSessionDialog() {
  const [open, setOpen] = useState(false);
  const [expiry, setExpiry] = useState("24h");
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const { sessionId, policyYaml, scenarios, results, activeTab } =
    usePlaygroundStore();
  const saveSession = useSaveSession();

  const handleShare = async () => {
    const result = await saveSession.mutateAsync({
      id: sessionId,
      policy_yaml: policyYaml,
      scenarios,
      results,
      active_tab: activeTab,
      ttl: expiry,
    });

    const url = `${window.location.origin}/playground/${result.id}`;
    setShareUrl(url);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent">
          Share
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-background p-6 shadow-lg">
          <Dialog.Title className="text-lg font-semibold">
            Share Playground Session
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">
            Generate a shareable link for this session.
          </Dialog.Description>

          <div className="mt-4 space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Link Expiry</label>
              <div className="flex gap-2">
                {expiryOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setExpiry(opt.value)}
                    className={`rounded-md px-3 py-1.5 text-sm ${
                      expiry === opt.value
                        ? "bg-primary text-primary-foreground"
                        : "border hover:bg-accent"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {!shareUrl ? (
              <button
                onClick={handleShare}
                disabled={saveSession.isPending}
                className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
              >
                {saveSession.isPending ? "Generating..." : "Generate Link"}
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    value={shareUrl}
                    readOnly
                    className="flex-1 rounded-md border bg-muted px-3 py-2 text-sm"
                  />
                  <button
                    onClick={handleCopy}
                    className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>
            )}

            {saveSession.isError && (
              <p className="text-sm text-destructive">
                {saveSession.error.message}
              </p>
            )}
          </div>

          <Dialog.Close asChild>
            <button
              className="absolute right-4 top-4 rounded-sm text-muted-foreground hover:text-foreground"
              aria-label="Close"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
