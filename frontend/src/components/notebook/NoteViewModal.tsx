"use client";

import { CalendarDays, ExternalLink, Pencil, Pin, Trash2 } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { formatMeetingDate } from "@/lib/format";
import type { Note } from "@/types/note";

export interface NoteViewModalProps {
  note: Note;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** Read-only note view with meeting/timestamp navigation. */
export function NoteViewModal({ note, onClose, onEdit, onDelete }: NoteViewModalProps) {
  const meetingHref = note.meeting
    ? `/meetings/${note.meeting.id}${
        note.sourceStartSeconds !== null ? `?t=${note.sourceStartSeconds}` : ""
      }`
    : null;

  return (
    <Modal
      open
      onClose={onClose}
      title={note.title}
      description={
        note.meeting
          ? `Linked to ${note.meeting.title}`
          : "Personal note · not linked to a meeting"
      }
      size="lg"
      footer={
        <>
          <Button
            variant="ghost"
            size="sm"
            className="mr-auto text-danger hover:text-danger"
            icon={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
            onClick={onDelete}
          >
            Delete
          </Button>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Pencil className="h-3.5 w-3.5" aria-hidden />}
            onClick={onEdit}
          >
            Edit note
          </Button>
        </>
      }
    >
      <div className="max-h-[62vh] space-y-4 overflow-y-auto pr-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={note.category === "meeting" ? "accent" : "neutral"}>
            {note.category === "meeting" ? "Meeting note" : "Personal"}
          </Badge>
          {note.source === "summary" ? <Badge tone="warning">AI summary source</Badge> : null}
          {note.source === "transcript" ? <Badge tone="neutral">Transcript source</Badge> : null}
          {note.isPinned ? (
            <Badge tone="accent">
              <Pin className="mr-1 h-3 w-3" aria-hidden />
              Pinned
            </Badge>
          ) : null}
          <span className="ml-auto text-[11.5px] text-ink-faint">
            Updated {formatMeetingDate(note.updatedAt)}
          </span>
        </div>

        {meetingHref ? (
          <Link
            href={meetingHref}
            className="inline-flex max-w-full items-center gap-2 rounded-lg border border-line bg-elevated px-3 py-2 text-[12.5px] text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-accent-ink" aria-hidden />
            <span className="truncate">{note.meeting?.title}</span>
            {note.sourceStartSeconds !== null ? (
              <span className="shrink-0 text-accent-ink">
                · {Math.floor(note.sourceStartSeconds / 60)}:
                {String(note.sourceStartSeconds % 60).padStart(2, "0")}
              </span>
            ) : null}
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
          </Link>
        ) : null}

        {note.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {note.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-md border border-line bg-elevated px-1.5 py-0.5 text-[11px] text-ink-faint"
              >
                #{tag.name}
              </span>
            ))}
          </div>
        ) : null}

        {note.content.trim() ? (
          <div
            className="note-content rounded-lg border border-line bg-base/40 px-4 py-3"
            dangerouslySetInnerHTML={{ __html: note.content }}
          />
        ) : (
          <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[12.5px] text-ink-faint">
            This note has no content yet.
          </p>
        )}
      </div>
    </Modal>
  );
}

export default NoteViewModal;
