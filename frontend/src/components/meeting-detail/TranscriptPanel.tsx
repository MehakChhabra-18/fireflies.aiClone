"use client";

import { ChevronDown, ChevronUp, FileText, Highlighter, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";

import { Button } from "@/components/common/Button";
import { SearchInput } from "@/components/common/SearchInput";
import { useToast } from "@/components/common/Toast";
import { AnnotationModal } from "@/components/meeting-detail/AnnotationModal";
import { TranscriptSegmentRow } from "@/components/meeting-detail/TranscriptSegmentRow";
import type {
  Annotation,
  AnnotationCreateInput,
  AnnotationUpdateInput,
} from "@/types/annotation";
import type { TranscriptSegment } from "@/types/meeting";

export interface TranscriptPanelProps {
  segments: TranscriptSegment[];
  annotations: Annotation[];
  /** Playhead in seconds; drives the active segment. */
  position: number;
  isPlaying: boolean;
  /** Automatic transcription is still running for this meeting. */
  processing?: boolean;
  onSeek: (seconds: number) => void;
  onCreateAnnotation: (input: AnnotationCreateInput) => Promise<Annotation>;
  onUpdateAnnotation: (annotationId: string, input: AnnotationUpdateInput) => Promise<Annotation>;
  onDeleteAnnotation: (annotationId: string) => Promise<void>;
  onSaveToNotebook: (segment: TranscriptSegment) => void;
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

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** Searchable, seekable and annotatable transcript. */
export function TranscriptPanel({
  segments,
  annotations,
  position,
  isPlaying,
  processing = false,
  onSeek,
  onCreateAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onSaveToNotebook,
}: TranscriptPanelProps) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [onlyAnnotated, setOnlyAnnotated] = useState(false);
  const [speaker, setSpeaker] = useState("");
  const [renderLimit, setRenderLimit] = useState(120);
  const [commentSegment, setCommentSegment] = useState<TranscriptSegment | null>(null);
  const [savingComment, setSavingComment] = useState(false);
  const [busySegmentId, setBusySegmentId] = useState<string | null>(null);

  const annotationBySegment = useMemo(
    () => new Map(annotations.map((annotation) => [annotation.segmentId, annotation])),
    [annotations],
  );
  const highlightedCount = annotations.filter((annotation) => annotation.isHighlighted).length;
  const commentCount = annotations.filter((annotation) => annotation.comment).length;
  const speakers = useMemo(() => {
    const seen = new Set<string>();
    for (const segment of segments) {
      if (segment.speakerName) seen.add(segment.speakerName);
    }
    return [...seen].sort((a, b) => a.localeCompare(b));
  }, [segments]);
  const baseSegments = useMemo(
    () =>
      segments.filter(
        (segment) =>
          (!onlyAnnotated || annotationBySegment.has(segment.id)) &&
          (!speaker || segment.speakerName === speaker),
      ),
    [segments, annotationBySegment, onlyAnnotated, speaker],
  );

  const needle = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      needle
        ? baseSegments.filter((segment) => segment.text.toLowerCase().includes(needle))
        : [],
    [baseSegments, needle],
  );

  const currentIndex = matches.length > 0 ? cursor % matches.length : 0;
  const currentMatch = matches[currentIndex];
  const activeIndex = useMemo(() => findActiveIndex(segments, position), [segments, position]);
  const activeId = segments[activeIndex]?.id;
  const currentMatchIndex = currentMatch
    ? baseSegments.findIndex((segment) => segment.id === currentMatch.id)
    : -1;
  const activeBaseIndex = activeId
    ? baseSegments.findIndex((segment) => segment.id === activeId)
    : -1;
  const effectiveLimit = Math.max(renderLimit, currentMatchIndex + 1, activeBaseIndex + 1);
  const renderedSegments = baseSegments.slice(0, effectiveLimit);
  const commentAnnotation = commentSegment
    ? (annotationBySegment.get(commentSegment.id) ?? null)
    : null;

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

  const toggleHighlight = useCallback(
    async (segment: TranscriptSegment) => {
      const annotation = annotationBySegment.get(segment.id) ?? null;
      setBusySegmentId(segment.id);
      try {
        if (annotation === null) {
          await onCreateAnnotation({
            segmentId: segment.id,
            isHighlighted: true,
            comment: null,
          });
        } else if (annotation.isHighlighted) {
          if (annotation.comment) {
            await onUpdateAnnotation(annotation.id, { isHighlighted: false });
          } else {
            await onDeleteAnnotation(annotation.id);
          }
        } else {
          await onUpdateAnnotation(annotation.id, { isHighlighted: true });
        }
      } catch (error: unknown) {
        toast.error("Could not update highlight", errorMessage(error, "Please try again."));
      } finally {
        setBusySegmentId(null);
      }
    },
    [annotationBySegment, onCreateAnnotation, onDeleteAnnotation, onUpdateAnnotation, toast],
  );

  const openComment = useCallback((segment: TranscriptSegment) => {
    setCommentSegment(segment);
  }, []);

  const saveToNotebookRef = useRef(onSaveToNotebook);
  useEffect(() => {
    saveToNotebookRef.current = onSaveToNotebook;
  }, [onSaveToNotebook]);
  const saveSegmentToNotebook = useCallback((segment: TranscriptSegment) => {
    saveToNotebookRef.current(segment);
  }, []);

  const saveComment = async (comment: string) => {
    if (!commentSegment) return;
    setSavingComment(true);
    try {
      if (commentAnnotation) {
        await onUpdateAnnotation(commentAnnotation.id, { comment });
      } else {
        await onCreateAnnotation({
          segmentId: commentSegment.id,
          isHighlighted: true,
          comment,
        });
      }
      setCommentSegment(null);
      toast.success("Comment saved", "The annotation is stored with this meeting.");
    } catch (error: unknown) {
      toast.error("Could not save comment", errorMessage(error, "Please try again."));
    } finally {
      setSavingComment(false);
    }
  };

  const deleteComment = async () => {
    if (!commentAnnotation) return;
    setSavingComment(true);
    try {
      if (commentAnnotation.isHighlighted) {
        await onUpdateAnnotation(commentAnnotation.id, { comment: null });
      } else {
        await onDeleteAnnotation(commentAnnotation.id);
      }
      setCommentSegment(null);
      toast.success("Comment deleted", "The transcript highlight is unchanged where it exists.");
    } catch (error: unknown) {
      toast.error("Could not delete comment", errorMessage(error, "Please try again."));
    } finally {
      setSavingComment(false);
    }
  };

  return (
    <>
      <section
        aria-label="Transcript"
        className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface lg:sticky lg:top-6"
      >
        <div className="border-b border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-ink">Transcript</h2>
            <div className="flex items-center gap-2 text-[12px] text-ink-faint">
              <span>
                {baseSegments.length !== segments.length
                  ? `${baseSegments.length} of ${segments.length}`
                  : segments.length}{" "}
                {segments.length === 1 ? "segment" : "segments"}
              </span>
              {annotations.length > 0 ? (
                <span className="inline-flex items-center gap-1 text-warning">
                  <Highlighter className="h-3 w-3" aria-hidden />
                  {highlightedCount} {highlightedCount === 1 ? "highlight" : "highlights"}
                  {commentCount > 0 ? ` · ${commentCount} comment${commentCount === 1 ? "" : "s"}` : ""}
                </span>
              ) : null}
            </div>
          </div>

          {segments.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <SearchInput
                value={query}
                onValueChange={(value) => {
                  setQuery(value);
                  setCursor(0);
                  setRenderLimit(120);
                }}
                onSubmit={() => stepMatch(1)}
                placeholder="Search transcript"
                aria-label="Search transcript"
                className="min-w-0 flex-1"
              />
              {speakers.length > 1 ? (
                <>
                  <label htmlFor="transcript-speaker" className="sr-only">
                    Filter transcript by speaker
                  </label>
                  <select
                    id="transcript-speaker"
                    value={speaker}
                    onChange={(event) => {
                      setSpeaker(event.target.value);
                      setRenderLimit(120);
                      setCursor(0);
                    }}
                    className="h-8 max-w-[160px] shrink-0 rounded-md border border-line bg-elevated px-2 text-[12px] text-ink outline-none transition-colors hover:border-line-strong focus:border-accent/60"
                  >
                    <option value="">All speakers</option>
                    {speakers.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </>
              ) : null}
              {annotations.length > 0 ? (
                <Button
                  variant={onlyAnnotated ? "secondary" : "ghost"}
                  size="sm"
                  className="h-8 shrink-0 px-2.5 text-[11.5px]"
                  aria-pressed={onlyAnnotated}
                  onClick={() => {
                    setOnlyAnnotated((value) => !value);
                    setRenderLimit(120);
                    setCursor(0);
                  }}
                  icon={<Highlighter className="h-3.5 w-3.5" aria-hidden />}
                >
                  {onlyAnnotated ? "Show all" : "Highlights only"}
                </Button>
              ) : null}
            </div>
          ) : null}

          {needle ? (
            <div className="mt-2 flex items-center justify-end gap-1">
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

        {segments.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center" aria-live="polite">
            {processing ? (
              <Loader2 className="h-6 w-6 animate-spin text-accent-ink" aria-hidden />
            ) : (
              <FileText className="h-6 w-6 text-ink-faint" aria-hidden />
            )}
            <p className="mt-3 text-[13px] font-medium text-ink">
              {processing ? "Transcribing recording…" : "No transcript yet"}
            </p>
            <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-ink-faint">
              {processing
                ? "Speech-to-text is running in the background. Segments will appear here automatically."
                : "This meeting has no transcript segments, so there is nothing to search or play back."}
            </p>
          </div>
        ) : baseSegments.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <Highlighter className="h-5 w-5 text-ink-faint" aria-hidden />
            <p className="mt-3 text-[13px] font-medium text-ink">
              {onlyAnnotated ? "No highlights yet" : speaker ? "No segments for this speaker" : "No segments to show"}
            </p>
            <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-ink-faint">
              {onlyAnnotated
                ? "Hover a transcript turn and use the highlighter or comment button."
                : speaker
                  ? `There are no transcript turns attributed to ${speaker}.`
                  : "Try clearing the current transcript filters."}
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => {
                setOnlyAnnotated(false);
                setSpeaker("");
                setRenderLimit(120);
              }}
            >
              Show all segments
            </Button>
          </div>
        ) : (
          <ol className="max-h-[70vh] min-h-0 space-y-0.5 overflow-y-auto p-2">
            {renderedSegments.map((segment) => (
              <TranscriptSegmentRow
                key={segment.id}
                segment={segment}
                annotation={annotationBySegment.get(segment.id) ?? null}
                isActive={segment.id === activeId}
                isCurrentMatch={segment.id === currentMatch?.id}
                query={needle ? query : ""}
                onSeek={onSeek}
                onToggleHighlight={toggleHighlight}
                onOpenComment={openComment}
                onSaveToNotebook={saveSegmentToNotebook}
                busy={busySegmentId === segment.id}
              />
            ))}
            {baseSegments.length > effectiveLimit ? (
              <li className="p-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    setRenderLimit(Math.min(baseSegments.length, effectiveLimit + 120))
                  }
                >
                  Show {Math.min(120, baseSegments.length - effectiveLimit)} more segments
                </Button>
              </li>
            ) : null}
          </ol>
        )}
      </section>

      {commentSegment ? (
        <AnnotationModal
          key={`${commentSegment.id}-${commentAnnotation?.updatedAt ?? "new"}`}
          segment={commentSegment}
          annotation={commentAnnotation}
          saving={savingComment}
          onClose={() => {
            if (!savingComment) setCommentSegment(null);
          }}
          onSave={(comment) => void saveComment(comment)}
          onDeleteComment={() => void deleteComment()}
        />
      ) : null}
    </>
  );
}

export default TranscriptPanel;
