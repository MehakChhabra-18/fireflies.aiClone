"use client";

import { AlertCircle, ArrowUpRight, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { AskFredMessage } from "@/hooks/useAskFred";
import { AskFredMessageItem } from "@/components/askfred/AskFredMessage";

export const SUGGESTED_QUESTIONS = [
  "What were the key decisions in this meeting?",
  "What tasks were assigned to each participant?",
  "What deadlines were discussed?",
  "Summarize the discussion about payments.",
  "What problems were raised during the meeting?",
  "What are the pending action items?",
] as const;

export interface AskFredConversationProps {
  messages: AskFredMessage[];
  pending: boolean;
  error: string | null;
  scopeLabel: string;
  onSuggest: (question: string) => void;
  disabled: boolean;
  /** Empty-state copy; the New Chat page overrides the AskFred wording. */
  heading?: string;
  description?: string;
  /** Message-row branding; New Chat uses "Assistant" and a chat icon. */
  assistantName?: string;
  assistantIcon?: "sparkles" | "message";
  /** Suggested questions shown before the first message. */
  suggestions?: readonly string[];
}

function ErrorNotice({ error }: { error: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-left text-[12.5px] leading-relaxed text-danger"
    >
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{error} Your question is back in the box, so you can send it again.</span>
    </div>
  );
}

function PendingIndicator({ scopeLabel }: { scopeLabel: string }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex items-center gap-3 text-[13px] text-ink-faint" role="status">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-soft text-accent-ink">
        <Sparkles className="h-3.5 w-3.5 animate-pulse" aria-hidden />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="flex items-center gap-1">
          {slow ? "Still searching" : "Searching"} {scopeLabel}
          <span className="inline-flex gap-0.5" aria-hidden>
            <span className="h-1 w-1 animate-bounce rounded-full bg-ink-faint [animation-delay:-0.3s]" />
            <span className="h-1 w-1 animate-bounce rounded-full bg-ink-faint [animation-delay:-0.15s]" />
            <span className="h-1 w-1 animate-bounce rounded-full bg-ink-faint" />
          </span>
        </span>
        {slow ? (
          <span className="text-[11.5px] text-ink-faint">
            The model is taking a little longer. You can keep waiting or try a narrower meeting.
          </span>
        ) : null}
      </span>
    </div>
  );
}

/** Scrollable conversation: suggested questions when empty, then the answers as they arrive. */
export function AskFredConversation({
  messages,
  pending,
  error,
  scopeLabel,
  onSuggest,
  disabled,
  heading = "Ask about your meetings",
  description,
  assistantName = "AskFred",
  assistantIcon = "sparkles",
  suggestions = SUGGESTED_QUESTIONS,
}: AskFredConversationProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, pending]);

  if (messages.length === 0 && !pending) {
    return (
      <div className="flex flex-col items-center py-8 text-center sm:py-12">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent-ink ring-1 ring-accent/30">
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        <h2 className="mt-4 text-[15px] font-semibold text-ink">{heading}</h2>
        <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-ink-faint">
          {description ??
            `AskFred answers from the transcripts, summaries and action items of ${scopeLabel}. Every answer shows where it came from.`}
        </p>

        {/* A failed first question leaves no messages, so the error has to render here too. */}
        {error ? <div className="mt-5 w-full max-w-2xl text-left"><ErrorNotice error={error} /></div> : null}

        <div className="mt-6 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
          {suggestions.map((question) => (
            <button
              key={question}
              type="button"
              disabled={disabled}
              onClick={() => onSuggest(question)}
              className="group flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-left text-[13px] text-ink-dim transition-colors hover:border-accent/50 hover:bg-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>{question}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-faint transition-colors group-hover:text-accent-ink" aria-hidden />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-2" aria-live="polite">
      {messages.map((message) => (
        <AskFredMessageItem
          key={message.id}
          message={message}
          assistantName={assistantName}
          assistantIcon={assistantIcon}
        />
      ))}

      {pending ? <PendingIndicator scopeLabel={scopeLabel} /> : null}

      {error ? <ErrorNotice error={error} /> : null}

      <div ref={endRef} />
    </div>
  );
}

export default AskFredConversation;
