"use client";

import { CheckCircle2, ArrowRight, FileText, NotebookPen } from "lucide-react";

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
  onGenerate: () => void;
  onSeek: (seconds: number) => void;
  onCreateActionItem: (input: ActionItemCreateInput) => Promise<ActionItem>;
  onUpdateActionItem: (itemId: string, input: ActionItemUpdateInput) => Promise<ActionItem>;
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

function BulletList({ items, icon }: { items: string[]; icon: "check" | "arrow" }) {
  const Icon = icon === "check" ? CheckCircle2 : ArrowRight;
  return (
    <ul className="mt-2.5 space-y-2">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-dim">
          <Icon
            className={icon === "check" ? "mt-0.5 h-3.5 w-3.5 shrink-0 text-success" : "mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-ink"}
            aria-hidden
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Left panel: AI status, overview, decisions, next steps, action items and chapters. */
export function SummaryPanel({
  summary,
  actionItems,
  topics,
  participants,
  position,
  hasTranscript,
  generating,
  generateError,
  onGenerate,
  onSeek,
  onCreateActionItem,
  onUpdateActionItem,
  onSaveToNotebook,
}: SummaryPanelProps) {
  const decisions = toBullets(summary?.decisions ?? null);
  const nextSteps = toBullets(summary?.nextSteps ?? null);

  return (
    <section aria-label="Meeting summary" className="space-y-6 rounded-xl border border-line bg-surface p-5">
      <AIStatusCard
        summary={summary}
        hasTranscript={hasTranscript}
        generating={generating}
        generateError={generateError}
        onGenerate={onGenerate}
      />

      {summary ? (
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
            <Heading>Key decisions</Heading>
            {decisions.length > 0 ? (
              <BulletList items={decisions} icon="check" />
            ) : (
              <p className="mt-2.5 text-[12.5px] text-ink-faint">No explicit decisions were recorded.</p>
            )}
          </div>

          {nextSteps.length > 0 ? (
            <div>
              <Heading>Next steps</Heading>
              <BulletList items={nextSteps} icon="arrow" />
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-line px-5 py-8 text-center">
          <FileText className="h-5 w-5 text-ink-faint" aria-hidden />
          <p className="mt-2.5 text-[13px] font-medium text-ink">Nothing summarised yet</p>
          <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-ink-faint">
            The overview, decisions and next steps appear here once the summary is generated.
          </p>
        </div>
      )}

      <ActionItemsSection
        items={actionItems}
        participants={participants}
        onCreate={onCreateActionItem}
        onUpdate={onUpdateActionItem}
      />

      <ChaptersSection topics={topics} position={position} onSeek={onSeek} />
    </section>
  );
}

export default SummaryPanel;
