"use client";

import { CalendarDays, MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { Dropdown } from "@/components/common/Dropdown";
import { formatMeetingDate } from "@/lib/format";
import { notePreview } from "@/lib/note";
import { cn } from "@/lib/cn";
import type { Note } from "@/types/note";

export interface NoteCardProps {
  note: Note;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPin: () => void;
}

function sourceLabel(note: Note): string | null {
  if (note.source === "summary") return "AI summary";
  if (note.source === "transcript") return "Transcript";
  return null;
}

/** One note in the Notebook list. Clicking the card opens the read view. */
export function NoteCard({ note, onView, onEdit, onDelete, onPin }: NoteCardProps) {
  const preview = notePreview(note.content);
  const source = sourceLabel(note);
  const visibleTags = note.tags.slice(0, 4);
  const hiddenTags = note.tags.length - visibleTags.length;

  return (
    <li className="group relative rounded-xl border border-line bg-surface transition-colors hover:border-line-strong">
      <button
        type="button"
        onClick={onView}
        className="flex w-full flex-col items-start gap-3 rounded-xl p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      >
        <div className="flex w-full items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {note.isPinned ? <Pin className="h-3.5 w-3.5 shrink-0 text-accent-ink" aria-label="Pinned" /> : null}
            <h3 className="truncate text-[14px] font-semibold text-ink">{note.title}</h3>
          </div>
          <span className="shrink-0 text-[11px] text-ink-faint">
            {formatMeetingDate(note.updatedAt)}
          </span>
        </div>

        <p className={cn("text-[12.5px] leading-relaxed text-ink-dim", preview ? "" : "italic text-ink-faint")}>
          {preview || "No content yet."}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={note.category === "meeting" ? "accent" : "neutral"}>
            {note.category === "meeting" ? "Meeting note" : "Personal"}
          </Badge>
          {source ? <Badge tone="neutral">{source}</Badge> : null}
          {visibleTags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-md border border-line bg-elevated px-1.5 py-0.5 text-[10.5px] text-ink-faint"
            >
              #{tag.name}
            </span>
          ))}
          {hiddenTags > 0 ? <span className="text-[10.5px] text-ink-faint">+{hiddenTags}</span> : null}
        </div>

        {note.meeting ? (
          <span className="flex max-w-full items-center gap-1.5 text-[11.5px] text-ink-faint">
            <CalendarDays className="h-3 w-3 shrink-0" aria-hidden />
            <span className="truncate">{note.meeting.title}</span>
            {note.sourceStartSeconds !== null ? (
              <span className="shrink-0 text-accent-ink">
                · {Math.floor(note.sourceStartSeconds / 60)}:
                {String(note.sourceStartSeconds % 60).padStart(2, "0")}
              </span>
            ) : null}
          </span>
        ) : null}
      </button>

      <div className="absolute right-2 top-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <Dropdown
          align="end"
          width={210}
          items={[
            { id: "view", label: "View note", onSelect: onView },
            { id: "edit", label: "Edit note", icon: Pencil, onSelect: onEdit },
            {
              id: "pin",
              label: note.isPinned ? "Unpin note" : "Pin note",
              icon: note.isPinned ? PinOff : Pin,
              onSelect: onPin,
            },
            {
              id: "delete",
              label: "Delete note",
              icon: Trash2,
              danger: true,
              separatorBefore: true,
              onSelect: onDelete,
            },
          ]}
          trigger={(props) => (
            <button
              ref={props.ref}
              type="button"
              onClick={props.onClick}
              aria-expanded={props["aria-expanded"]}
              aria-haspopup={props["aria-haspopup"]}
              aria-controls={props["aria-controls"]}
              aria-label={`Actions for ${note.title}`}
              className="flex h-7 w-7 items-center justify-center rounded-md bg-surface/80 text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden />
            </button>
          )}
        />
      </div>
    </li>
  );
}

export default NoteCard;
