"use client";

import { BookOpen } from "lucide-react";
import { useMemo } from "react";

import { cn } from "@/lib/cn";
import { formatClock } from "@/lib/format";
import type { MeetingTopic } from "@/types/meeting";

export interface ChaptersSectionProps {
  topics: MeetingTopic[];
  position: number;
  onSeek: (seconds: number) => void;
}

/**
 * Timestamped chapters (clickable, seek the player) plus any plain topic tags.
 * Chapters come from AI generation; seeded topics have no timing and show as tags.
 */
export function ChaptersSection({ topics, position, onSeek }: ChaptersSectionProps) {
  const chapters = useMemo(
    () =>
      topics
        .filter((topic) => topic.startSeconds !== null)
        .sort((a, b) => (a.startSeconds ?? 0) - (b.startSeconds ?? 0)),
    [topics],
  );
  const tags = useMemo(() => topics.filter((topic) => topic.startSeconds === null), [topics]);

  let activeId: string | null = null;
  for (const chapter of chapters) {
    if ((chapter.startSeconds ?? 0) <= position) activeId = chapter.id;
  }

  return (
    <section aria-labelledby="chapters-heading">
      <div className="flex items-center gap-2">
        <BookOpen className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
        <h3 id="chapters-heading" className="text-[12px] font-semibold uppercase tracking-wider text-ink-faint">
          Topics &amp; chapters
        </h3>
      </div>

      {chapters.length > 0 ? (
        <ol className="mt-3 space-y-1.5">
          {chapters.map((chapter) => {
            const start = chapter.startSeconds ?? 0;
            const isActive = chapter.id === activeId;
            return (
              <li key={chapter.id}>
                <button
                  type="button"
                  onClick={() => onSeek(start)}
                  aria-current={isActive ? "true" : undefined}
                  aria-label={`Jump to chapter ${chapter.name} at ${formatClock(start)}`}
                  title={`Seek to ${formatClock(start)}`}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                    isActive
                      ? "border-accent/40 bg-accent-soft/50"
                      : "border-line bg-elevated/50 hover:border-line-strong",
                  )}
                >
                  <span className="mt-px shrink-0 rounded bg-surface px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-accent-ink">
                    {formatClock(start)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium capitalize text-ink">
                      {chapter.name}
                    </span>
                    {chapter.description ? (
                      <span className="mt-0.5 block text-[12px] leading-relaxed text-ink-faint">
                        {chapter.description}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}

      {tags.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Topics">
          {tags.map((topic) => (
            <li
              key={topic.id}
              className="rounded-full border border-line bg-elevated px-2.5 py-0.5 text-[12px] lowercase text-ink-dim"
            >
              {topic.name}
            </li>
          ))}
        </ul>
      ) : null}

      {chapters.length === 0 && tags.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-line px-4 py-5 text-center text-[12.5px] leading-relaxed text-ink-faint">
          Chapters appear here once an AI summary is generated from the transcript.
        </p>
      ) : null}
    </section>
  );
}

export default ChaptersSection;
