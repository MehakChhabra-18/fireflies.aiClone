"use client";

import { ChevronDown, ChevronUp, FileText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/common/Button";
import { SearchInput } from "@/components/common/SearchInput";
import { TranscriptSegmentRow } from "@/components/meeting-detail/TranscriptSegmentRow";
import type { TranscriptSegment } from "@/types/meeting";

export interface TranscriptPanelProps {
  segments: TranscriptSegment[];
  /** Playhead in seconds; drives the active segment. */
  position: number;
  isPlaying: boolean;
  onSeek: (seconds: number) => void;
}

/** Index of the last segment that has started by `position`, or -1 before the first. */
function findActiveIndex(segments: TranscriptSegment[], position: number): number {
  let active = -1;
  for (let index = 0; index < segments.length; index += 1) {
    if (segments[index].startSeconds <= position) active = index;
    else break;
  }
  return active;
}

function scrollToSegment(segmentId: string, block: ScrollLogicalPosition): void {
  document
    .getElementById(`segment-${segmentId}`)
    ?.scrollIntoView({ block, behavior: "smooth" });
}

/** Searchable, seekable transcript. Segments are the single source for search and playback. */
export function TranscriptPanel({ segments, position, isPlaying, onSeek }: TranscriptPanelProps) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  const needle = query.trim().toLowerCase();

  const matches = useMemo(
    () =>
      needle
        ? segments.filter((segment) => segment.text.toLowerCase().includes(needle))
        : [],
    [segments, needle],
  );

  const currentIndex = matches.length > 0 ? cursor % matches.length : 0;
  const currentMatch = matches[currentIndex];
  const activeIndex = useMemo(() => findActiveIndex(segments, position), [segments, position]);
  const activeId = segments[activeIndex]?.id;

  // Bring the current search hit into view whenever it changes (typing or stepping).
  useEffect(() => {
    if (currentMatch) scrollToSegment(currentMatch.id, "center");
  }, [currentMatch]);

  // Follow the playhead, but only while playing and not stepping through search hits.
  useEffect(() => {
    if (!isPlaying || !activeId || needle) return;
    scrollToSegment(activeId, "nearest");
  }, [activeId, isPlaying, needle]);

  const stepMatch = (delta: number) => {
    if (matches.length === 0) return;
    setCursor((current) => (current + delta + matches.length) % matches.length);
  };

  return (
    <section
      aria-label="Transcript"
      className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface lg:sticky lg:top-6"
    >
      <div className="border-b border-line p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[13px] font-semibold text-ink">Transcript</h2>
          <span className="text-[12px] text-ink-faint">
            {segments.length} {segments.length === 1 ? "segment" : "segments"}
          </span>
        </div>

        {segments.length > 0 ? (
          <div className="mt-3 flex items-center gap-2">
            <SearchInput
              value={query}
              onValueChange={(value) => {
                setQuery(value);
                setCursor(0);
              }}
              onSubmit={() => stepMatch(1)}
              placeholder="Search transcript"
              aria-label="Search transcript"
              className="min-w-0 flex-1"
            />
            {needle ? (
              <div className="flex shrink-0 items-center gap-1">
                <span
                  className="min-w-[4.5rem] text-center text-[12px] tabular-nums text-ink-faint"
                  aria-live="polite"
                >
                  {matches.length > 0 ? `${currentIndex + 1} of ${matches.length}` : "No matches"}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 px-0"
                  aria-label="Previous match"
                  disabled={matches.length === 0}
                  onClick={() => stepMatch(-1)}
                >
                  <ChevronUp className="h-4 w-4" aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 px-0"
                  aria-label="Next match"
                  disabled={matches.length === 0}
                  onClick={() => stepMatch(1)}
                >
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {segments.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <FileText className="h-6 w-6 text-ink-faint" aria-hidden />
          <p className="mt-3 text-[13px] font-medium text-ink">No transcript yet</p>
          <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-ink-faint">
            This meeting has no transcript segments, so there is nothing to search or play back.
          </p>
        </div>
      ) : (
        <ol className="max-h-[70vh] min-h-0 space-y-0.5 overflow-y-auto p-2">
          {segments.map((segment, index) => (
            <TranscriptSegmentRow
              key={segment.id}
              segment={segment}
              isActive={index === activeIndex}
              isCurrentMatch={segment.id === currentMatch?.id}
              query={needle ? query : ""}
              onSeek={onSeek}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

export default TranscriptPanel;
