"use client";

import { MessageSquareText, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { formatClock } from "@/lib/format";
import type { Annotation } from "@/types/annotation";
import type { TranscriptSegment } from "@/types/meeting";

const MAX_COMMENT_CHARS = 2000;

export interface AnnotationModalProps {
  segment: TranscriptSegment;
  annotation: Annotation | null;
  saving: boolean;
  onClose: () => void;
  onSave: (comment: string) => void;
  onDeleteComment: () => void;
}

/** Comment editor for one transcript turn. Rendered only while a turn is selected. */
export function AnnotationModal({
  segment,
  annotation,
  saving,
  onClose,
  onSave,
  onDeleteComment,
}: AnnotationModalProps) {
  const [value, setValue] = useState(annotation?.comment ?? "");
  const trimmed = value.trim();

  return (
    <Modal
      open
      onClose={onClose}
      title={`Comment at ${formatClock(segment.startSeconds)}`}
      description={`${segment.speakerName} · "${segment.text.slice(0, 110)}${segment.text.length > 110 ? "…" : ""}"`}
      size="md"
      footer={
        <>
          {annotation?.comment ? (
            <Button
              variant="ghost"
              size="sm"
              className="mr-auto text-danger hover:text-danger"
              icon={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
              disabled={saving}
              onClick={onDeleteComment}
            >
              Delete comment
            </Button>
          ) : null}
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={saving}
            disabled={!trimmed}
            onClick={() => onSave(trimmed)}
          >
            Save comment
          </Button>
        </>
      }
    >
      <label htmlFor="annotation-comment" className="block text-[12.5px] font-medium text-ink-dim">
        Your comment
      </label>
      <textarea
        id="annotation-comment"
        autoFocus
        rows={5}
        maxLength={MAX_COMMENT_CHARS}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Why is this moment important? Add context, a follow-up or a decision to revisit."
        className="mt-2 w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 text-[13px] leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60"
      />
      <div className="mt-1.5 flex items-center justify-between text-[11.5px] text-ink-faint">
        <span className="inline-flex items-center gap-1.5">
          <MessageSquareText className="h-3.5 w-3.5" aria-hidden />
          Saved with this meeting
        </span>
        <span className="tabular-nums">
          {value.length}/{MAX_COMMENT_CHARS}
        </span>
      </div>
    </Modal>
  );
}

export default AnnotationModal;
