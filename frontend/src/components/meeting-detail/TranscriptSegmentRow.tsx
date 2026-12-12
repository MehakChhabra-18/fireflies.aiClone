"use client";

import { Avatar } from "@/components/common/Avatar";
import { HighlightedText } from "@/components/meeting-detail/HighlightedText";
import { cn } from "@/lib/cn";
import { formatClock } from "@/lib/format";
import type { TranscriptSegment } from "@/types/meeting";

export interface TranscriptSegmentRowProps {
  segment: TranscriptSegment;
  isActive: boolean;
  isCurrentMatch: boolean;
  query: string;
  onSeek: (seconds: number) => void;
}

/** One speaker turn. Clicking it seeks the player to the turn's start. */
export function TranscriptSegmentRow({
  segment,
  isActive,
  isCurrentMatch,
  query,
  onSeek,
}: TranscriptSegmentRowProps) {
  const clock = formatClock(segment.startSeconds);

  return (
    <li id={`segment-${segment.id}`} className="scroll-mt-2">
      <button
        type="button"
        onClick={() => onSeek(segment.startSeconds)}
        aria-current={isActive ? "true" : undefined}
        aria-label={`Play from ${clock}, ${segment.speakerName}`}
        className={cn(
          "flex w-full gap-3 rounded-lg border-l-2 px-3 py-2.5 text-left transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
          isActive
            ? "border-accent bg-accent-soft/50"
            : "border-transparent hover:bg-white/[0.035]",
          isCurrentMatch && "ring-1 ring-warning/60",
        )}
      >
        <Avatar name={segment.speakerName} size="sm" className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="truncate text-[12.5px] font-medium text-ink">
              {segment.speakerName}
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-ink-faint">{clock}</span>
            {segment.timestampsEstimated ? (
              <span className="shrink-0 text-[10.5px] text-warning" title="Timing was estimated because the imported text had no timestamps">
                estimated
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed text-ink-dim">
            <HighlightedText text={segment.text} query={query} />
          </p>
        </div>
      </button>
    </li>
  );
}

export default TranscriptSegmentRow;
