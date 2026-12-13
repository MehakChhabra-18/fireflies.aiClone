"use client";

import { Clock, Info, MessageSquare, Sparkles } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/common/Badge";
import type { AskFredMessage as Message } from "@/hooks/useAskFred";
import { formatClock } from "@/lib/format";
import type { AskFredBasis, AskFredReference } from "@/types/transcript";

const basisCopy: Record<AskFredBasis, { label: string; tone: "success" | "warning" | "neutral"; note: string }> = {
  explicit: { label: "Stated in the meetings", tone: "success", note: "Supported by what was said or recorded." },
  inferred: {
    label: "Inferred",
    tone: "warning",
    note: "A reasonable reading of the meetings, not a direct statement.",
  },
  not_found: {
    label: "Not covered",
    tone: "neutral",
    note: "The selected meetings do not answer this.",
  },
};

function lines(text: string): string[] {
  return text.split("\n").map((line) => line.trimEnd());
}

function referenceHref(reference: AskFredReference): string {
  const base = `/meetings/${reference.meetingId}`;
  return reference.startSeconds === null ? base : `${base}?t=${reference.startSeconds}`;
}

function ReferenceChip({ reference }: { reference: AskFredReference }) {
  const when = reference.startSeconds === null ? "Notes" : formatClock(reference.startSeconds);
  return (
    <Link
      href={referenceHref(reference)}
      className="group inline-flex max-w-full items-center gap-2 rounded-md border border-line bg-elevated px-2.5 py-1.5 text-left text-[12px] text-ink-dim transition-colors hover:border-accent/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
    >
      <Clock className="h-3 w-3 shrink-0 text-ink-faint group-hover:text-accent-ink" aria-hidden />
      <span className="shrink-0 tabular-nums text-accent-ink">{when}</span>
      <span className="truncate">{reference.meetingTitle}</span>
      {reference.speaker ? <span className="shrink-0 text-ink-faint">· {reference.speaker}</span> : null}
    </Link>
  );
}

export interface AskFredMessageProps {
  message: Message;
  /** "AskFred" on the scoped page, "Assistant" on New Chat. */
  assistantName?: string;
  assistantIcon?: "sparkles" | "message";
}

/** One turn: the user's question, or an assistant answer with its evidence and references. */
export function AskFredMessageItem({
  message,
  assistantName = "AskFred",
  assistantIcon = "sparkles",
}: AskFredMessageProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-[13.5px] leading-relaxed text-white">
          {message.content}
        </p>
      </div>
    );
  }

  const answer = message.answer;
  const copy = answer ? basisCopy[answer.basis] : null;
  const AssistantIcon = assistantIcon === "message" ? MessageSquare : Sparkles;

  return (
    <article className="flex gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-ink">
        <AssistantIcon className="h-3.5 w-3.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-medium text-ink-dim">{assistantName}</span>
          {copy ? <Badge tone={copy.tone}>{copy.label}</Badge> : null}
          {answer?.model.startsWith("local-extractive") ? (
            <Badge tone="warning">Local fallback</Badge>
          ) : null}
          {answer ? (
            <span className="text-[11.5px] text-ink-faint">
              {answer.scope === "all" ? "Across all meetings" : "This meeting"}
            </span>
          ) : null}
        </div>

        <div className="space-y-2 text-[13.5px] leading-relaxed text-ink">
          {lines(message.content).map((line, index) =>
            line.trim().length === 0 ? (
              <div key={index} className="h-1" />
            ) : line.trim().startsWith("- ") || line.trim().startsWith("• ") ? (
              <p key={index} className="flex gap-2 pl-1">
                <span className="text-accent-ink" aria-hidden>•</span>
                <span>{line.trim().replace(/^[-•]\s+/, "")}</span>
              </p>
            ) : (
              <p key={index}>{line}</p>
            ),
          )}
        </div>

        {copy ? (
          <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-ink-faint">
            <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
            {copy.note}
          </p>
        ) : null}

        {answer?.model.startsWith("local-extractive") ? (
          <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-warning">
            <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
            Gemini was unavailable. This answer quotes retrieved transcript/notes text only.
          </p>
        ) : null}

        {answer && answer.references.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Sources</p>
            <div className="flex flex-wrap gap-2">
              {answer.references.map((reference) => (
                <ReferenceChip key={`${reference.meetingId}-${reference.startSeconds ?? "notes"}`} reference={reference} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default AskFredMessageItem;
