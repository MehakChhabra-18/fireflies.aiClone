"use client";

import { ArrowUp, Paperclip } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { SuggestedPrompts } from "@/components/home/SuggestedPrompts";
import { cn } from "@/lib/cn";

/**
 * Chat-first area of the Home screen. Questions are handed to AskFred with the
 * same grounded pipeline as the dedicated route (no separate prompt path).
 */
export function ChatPanel() {
  const [value, setValue] = useState("");
  const router = useRouter();

  const submit = () => {
    const question = value.trim();
    if (!question) return;
    router.push(`/askfred?q=${encodeURIComponent(question)}`);
  };

  return (
    <section aria-label="Ask about your meetings" className="mt-7">
      <SuggestedPrompts onSelect={setValue} />

      <div
        className={cn(
          "mt-3 rounded-xl border border-line bg-surface p-3",
          "transition-colors duration-150 focus-within:border-accent/50",
        )}
      >
        <label htmlFor="ask-input" className="sr-only">
          Ask a question about your meetings
        </label>
        <textarea
          id="ask-input"
          rows={3}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Ask anything about your meetings, transcripts, decisions or action items…"
          className="w-full resize-none bg-transparent px-1 text-sm leading-relaxed text-ink outline-none placeholder:text-ink-faint"
        />

        <div className="mt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            aria-label="Import a transcript"
            onClick={() => router.push("/meetings?import=1")}
            title="Import a transcript"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-white/[0.05] hover:text-ink"
          >
            <Paperclip className="h-4 w-4" aria-hidden />
          </button>

          <div className="flex items-center gap-3">
            <span className="hidden text-[11.5px] text-ink-faint sm:inline">
              Enter to send · Shift + Enter for a new line
            </span>
            <button
              type="button"
              onClick={submit}
              disabled={!value.trim()}
              aria-label="Send question"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150",
                value.trim()
                  ? "bg-accent text-white hover:bg-accent-strong"
                  : "bg-elevated text-ink-faint",
              )}
            >
              <ArrowUp className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ChatPanel;
