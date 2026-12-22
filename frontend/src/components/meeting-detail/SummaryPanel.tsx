"use client";

import { ArrowRight, CheckCircle2, FileText, NotebookPen } from "lucide-react";

import { ActionItemsSection } from "@/components/meeting-detail/ActionItemsSection";
import { AIStatusCard } from "@/components/meeting-detail/AIStatusCard";
import { ChaptersSection } from "@/components/meeting-detail/ChaptersSection";
import { Button } from "@/components/common/Button";
import type {
  ActionItem,
  ActionItemCreateInput,
  ActionItemUpdateInput,
  MeetingTopic,
  Participant,
  Summary,
} from "@/types/meeting";

export interface SummaryPanelProps {
  summary: Summary | null;
  actionItems: ActionItem[];
  topics: MeetingTopic[];
  participants: Participant[];
  position: number;
  hasTranscript: boolean;
  generating: boolean;
  generateError: string | null;
  notice: string | null;
  /** Automatic upload processing is running; disable duplicate generation. */
  pipelineBusy?: boolean;
  onGenerate: () => void;
  onSeek: (seconds: number) => void;
  onCreateActionItem: (input: ActionItemCreateInput) => Promise<ActionItem>;
  onUpdateActionItem: (itemId: string, input: ActionItemUpdateInput) => Promise<ActionItem>;
  onDeleteActionItem: (itemId: string) => Promise<void>;
  onSaveToNotebook?: () => void;
}

/** Stored bullets ("- item" per line) back into a clean list. */
export function toBullets(text: string | null): string[] {
  if (!text) return [];
  return text
    .split("\n")
    .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
    .filter((line) => line.length > 0);
}

function Heading({ children }: { children: string }) {
  return (
    <h3 className="text-[12px] font-semibold uppercase tracking-wider text-ink-faint">{children}</h3>
  );
}

function BulletList({ items, icon }: { items: string[]; icon: "check" | "arrow" | "dot" }) {
  const Icon = icon === "check" ? CheckCircle2 : icon === "arrow" ? ArrowRight : null;
  return (
    <ul className="mt-2.5 space-y-2">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-dim">
          {Icon ? (
            <Icon
              className={
                icon === "check"
                  ? "mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                  : "mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-ink"
              }
              aria-hidden
            />
          ) : (
            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" aria-hidden />
          )}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function EmptyCopy({ children }: { children: string }) {
  return <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-faint">{children}</p>;
}

/** Placeholder shown while the first summary for a meeting is being generated. */
function GeneratingSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <p className="text-[12px] text-ink-faint">Reading the transcript…</p>
      <div className="h-3 w-1/3 animate-pulse rounded bg-control" />
      <div className="h-3 w-full animate-pulse rounded bg-control/80" />
      <div className="h-3 w-11/12 animate-pulse rounded bg-control/80" />
      <div className="h-3 w-2/3 animate-pulse rounded bg-control/80" />
      <div className="pt-2">
        <div className="h-3 w-1/4 animate-pulse rounded bg-control" />
        <div className="mt-2 h-3 w-10/12 animate-pulse rounded bg-control/80" />
        <div className="mt-2 h-3 w-9/12 animate-pulse rounded bg-control/80" />
      </div>
    </div>
  );
}

/** Left panel: AI status, overview, key points, decisions, next steps, action items and chapters. */
export function SummaryPanel({
  summary,
  actionItems,
  topics,
  participants,
  position,
  hasTranscript,
  generating,
  generateError,
  notice,
  pipelineBusy = false,
  onGenerate,
  onSeek,
  onCreateActionItem,
  onUpdateActionItem,
  onDeleteActionItem,
  onSaveToNotebook,
}: SummaryPanelProps) {
  const keyPoints = toBullets(summary?.keyPoints ?? null);
  const decisions = toBullets(summary?.decisions ?? null);
  const nextSteps = toBullets(summary?.nextSteps ?? null);

  return (
    <section
      aria-label="Meeting summary"
      aria-busy={generating || pipelineBusy}
      className="space-y-6 rounded-xl border border-line bg-surface p-5"
    >
      <AIStatusCard
        summary={summary}
        hasTranscript={hasTranscript}
        generating={generating}
        generateError={generateError}
        notice={notice}
        pipelineBusy={pipelineBusy}
        onGenerate={onGenerate}
      />

      {(generating || pipelineBusy) && !summary ? (
        <GeneratingSkeleton />
      ) : summary ? (
        <>
          {onSaveToNotebook ? (
            <Button
              variant="ghost"
              size="sm"
              className="-mt-2 w-fit px-2 text-[11.5px]"
              icon={<NotebookPen className="h-3.5 w-3.5" aria-hidden />}
              onClick={onSaveToNotebook}
            >
              Save summary to Notebook
            </Button>
          ) : null}

          <div>
            <Heading>Overview</Heading>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink">{summary.content}</p>
          </div>

          <div>
            <Heading>Key points</Heading>
            {keyPoints.length > 0 ? (
              <BulletList items={keyPoints} icon="dot" />
            ) : (
              <EmptyCopy>
                {summary.generatedBy
                  ? "No key points were generated for this meeting."
                  : "This stored summary has no key points. Regenerate with AI to add them."}
              </EmptyCopy>
            )}
          </div>

          <div>
            <Heading>Key decisions</Heading>
            {decisions.length > 0 ? (
              <BulletList items={decisions} icon="check" />
            ) : (
              <EmptyCopy>No explicit decisions were recorded in this meeting.</EmptyCopy>
            )}
          </div>

          <div>
            <Heading>Next steps</Heading>
            {nextSteps.length > 0 ? (
              <BulletList items={nextSteps} icon="arrow" />
            ) : (
              <EmptyCopy>No next steps were identified in this meeting.</EmptyCopy>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-line px-5 py-8 text-center">
          <FileText className="h-5 w-5 text-ink-faint" aria-hidden />
          <p className="mt-2.5 text-[13px] font-medium text-ink">Nothing summarised yet</p>
          <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-ink-faint">
            The overview, key points, decisions, next steps, action items and chapters appear here
            once the summary is generated.
          </p>
        </div>
      )}

      <ActionItemsSection
        items={actionItems}
        participants={participants}
        onCreate={onCreateActionItem}
        onUpdate={onUpdateActionItem}
        onDelete={onDeleteActionItem}
      />

      <ChaptersSection topics={topics} position={position} onSeek={onSeek} />
    </section>
  );
}

export default SummaryPanel;
