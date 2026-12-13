"use client";

import { memo } from "react";

import { Highlighter, MessageSquareText, NotebookPen, Pencil } from "lucide-react";

import { Avatar } from "@/components/common/Avatar";
import { HighlightedText } from "@/components/meeting-detail/HighlightedText";
import { cn } from "@/lib/cn";
import { formatClock } from "@/lib/format";
import type { Annotation } from "@/types/annotation";
import type { TranscriptSegment } from "@/types/meeting";

export interface TranscriptSegmentRowProps {
  segment: TranscriptSegment;
  annotation: Annotation | null;
  isActive: boolean;
  isCurrentMatch: boolean;
  query: string;
  onSeek: (seconds: number) => void;
  onToggleHighlight: (segment: TranscriptSegment) => void;
  onOpenComment: (segment: TranscriptSegment) => void;
  onSaveToNotebook: (segment: TranscriptSegment) => void;
  busy?: boolean;
}

const actionClass =
  "flex h-7 w-7 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-white/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:opacity-40";

/** One speaker turn with seek, highlight and comment actions. */
export const TranscriptSegmentRow = memo(function TranscriptSegmentRow({
  segment,
  annotation,
  isActive,
  isCurrentMatch,
  query,
  onSeek,
  onToggleHighlight,
  onOpenComment,
  onSaveToNotebook,
  busy = false,
}: TranscriptSegmentRowProps) {
  const clock = formatClock(segment.startSeconds);
  const highlighted = annotation?.isHighlighted ?? false;
  const hasComment = Boolean(annotation?.comment);

  return (
    <li
      id={`segment-${segment.id}`}
      className={cn(
        "transcript-row group scroll-mt-2 overflow-hidden rounded-lg border-l-2 transition-colors",
        isActive
          ? "border-accent bg-accent-soft/50"
          : highlighted
            ? "border-warning/80 bg-warning/[0.055]"
            : "border-transparent hover:bg-white/[0.035]",
        isCurrentMatch && "ring-1 ring-warning/60",
      )}
    >
      <div className="flex items-start gap-1 pr-1.5">
        <button
          type="button"
          onClick={() => onSeek(segment.startSeconds)}
          aria-current={isActive ? "true" : undefined}
          aria-label={`Play from ${clock}, ${segment.speakerName}`}
          className="flex min-w-0 flex-1 gap-3 rounded-md px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
        >
          <Avatar name={segment.speakerName} size="sm" className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="truncate text-[12.5px] font-medium text-ink">
                {segment.speakerName}
              </span>
              <span className="shrink-0 text-[11px] tabular-nums text-ink-faint">{clock}</span>
              {segment.timestampsEstimated ? (
                <span
                  className="shrink-0 text-[10.5px] text-warning"
                  title="Timing was estimated because the imported text had no timestamps"
                >
                  estimated
                </span>
              ) : null}
              {highlighted ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-medium text-warning">
                  <Highlighter className="h-3 w-3" aria-hidden />
                  Highlighted
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-dim">
              <HighlightedText text={segment.text} query={query} />
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-0.5 py-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onToggleHighlight(segment)}
            aria-label={highlighted ? "Remove highlight" : "Highlight segment"}
            aria-pressed={highlighted}
            title={highlighted ? "Remove highlight" : "Highlight segment"}
            disabled={busy}
            className={cn(actionClass, highlighted && "text-warning hover:text-warning")}
          >
            <Highlighter className="h-3.5 w-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onOpenComment(segment)}
            aria-label={hasComment ? "Edit comment" : "Add comment"}
            title={hasComment ? "Edit comment" : "Add comment"}
            disabled={busy}
            className={cn(actionClass, hasComment && "text-accent-ink hover:text-accent-ink")}
          >
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onSaveToNotebook(segment)}
            aria-label="Save to notebook"
            title="Save to notebook"
            disabled={busy}
            className={actionClass}
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>

      {annotation?.comment ? (
        <div className="mx-3 mb-2.5 flex items-start gap-2 rounded-md border-l-2 border-warning/60 bg-warning/[0.06] px-3 py-2">
          <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden />
          <p className="line-clamp-3 min-w-0 flex-1 text-[12.5px] leading-relaxed text-ink-dim">
            {annotation.comment}
          </p>
          <button
            type="button"
            onClick={() => onOpenComment(segment)}
            aria-label="Edit comment"
            className={cn(actionClass, "h-6 w-6 shrink-0")}
          >
            <Pencil className="h-3 w-3" aria-hidden />
          </button>
        </div>
      ) : null}
    </li>
  );
});

export default TranscriptSegmentRow;
