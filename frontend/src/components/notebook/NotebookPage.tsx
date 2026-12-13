"use client";

import {
  ChevronDown,
  Link2,
  Loader2,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Tag,
  X,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/common/Button";
import { Dropdown } from "@/components/common/Dropdown";
import { EmptyState } from "@/components/common/EmptyState";
import { SearchInput } from "@/components/common/SearchInput";
import { useToast } from "@/components/common/Toast";
import { DeleteNoteDialog } from "@/components/notebook/DeleteNoteDialog";
import { NoteCard } from "@/components/notebook/NoteCard";
import { NoteModal } from "@/components/notebook/NoteModal";
import { NoteViewModal } from "@/components/notebook/NoteViewModal";
import { useNoteTags } from "@/hooks/useNoteTags";
import { useNotes, type NoteFilter } from "@/hooks/useNotes";
import { notesApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Note, NoteDraft, NoteSort } from "@/types/note";

const FILTERS: { id: NoteFilter; label: string; icon?: typeof Pin }[] = [
  { id: "all", label: "All notes" },
  { id: "meeting", label: "Meeting notes" },
  { id: "personal", label: "Personal notes" },
  { id: "pinned", label: "Pinned notes", icon: Pin },
];

const SORT_LABELS: Record<NoteSort, string> = {
  updated: "Recently updated",
  created: "Recently created",
  title: "Alphabetical",
};

function NoteSkeleton() {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="app-skeleton h-4 w-2/3 rounded" />
      <div className="app-skeleton mt-3 h-3 w-full rounded" />
      <div className="app-skeleton mt-2 h-3 w-5/6 rounded" />
      <div className="app-skeleton mt-4 h-5 w-28 rounded-full" />
    </div>
  );
}

/** Notebook route: personal and meeting-linked notes with rich text and tags. */
export function NotebookPage({ initialMeetingId = "" }: { initialMeetingId?: string }) {
  const notes = useNotes(initialMeetingId);
  const tags = useNoteTags();
  const toast = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState<NoteDraft | null>(null);
  const [editing, setEditing] = useState<Note | null>(null);
  const [viewing, setViewing] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);

  const openCreate = (nextDraft: NoteDraft | null = null) => {
    setDraft(nextDraft);
    setCreateOpen(true);
    setEditing(null);
  };

  const handleSaved = () => {
    setCreateOpen(false);
    setEditing(null);
    setDraft(null);
    notes.refresh();
    tags.refetch();
  };

  const handleDeleted = () => {
    setDeleting(null);
    setViewing(null);
    setEditing(null);
    notes.refresh();
    tags.refetch();
  };

  const togglePin = async (note: Note) => {
    try {
      await notesApi.update(note.id, { isPinned: !note.isPinned });
      notes.refresh();
      toast.success(note.isPinned ? "Note unpinned" : "Note pinned", note.title);
    } catch (caught: unknown) {
      toast.error(
        "Could not update note",
        caught instanceof Error ? caught.message : "Please try again.",
      );
    }
  };

  const selectedTag = tags.tags.find((tag) => tag.name === notes.filters.tag);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-accent-ink">
            <NotebookPen className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-ink">Notebook</h1>
            <p className="mt-1 text-[13px] text-ink-faint">
              Organize your ideas and meeting insights.
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          icon={<Plus className="h-4 w-4" aria-hidden />}
          onClick={() => openCreate()}
        >
          Create note
        </Button>
      </header>

      {notes.filters.meetingId ? (
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-line bg-elevated px-3 py-1 text-[11.5px] text-ink-dim">
          <Link2 className="h-3 w-3 text-ink-faint" aria-hidden />
          Notes linked to this meeting
          <button
            type="button"
            onClick={notes.clearFilters}
            className="font-medium text-accent-ink transition-colors hover:text-ink"
          >
            Show all notes
          </button>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <SearchInput
          value={notes.filters.search}
          onValueChange={notes.setSearch}
          placeholder="Search notes by title or content…"
          aria-label="Search notes"
          className="w-full sm:w-80"
        />
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
          {FILTERS.map((filter) => {
            const Icon = filter.icon;
            const active = notes.filters.filter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => notes.setFilter(filter.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors",
                  active ? "bg-elevated text-ink shadow-sm" : "text-ink-faint hover:text-ink",
                )}
              >
                {Icon ? <Icon className="h-3 w-3" aria-hidden /> : null}
                {filter.label}
              </button>
            );
          })}
        </div>

        <Dropdown
          align="end"
          width={200}
          items={tags.tags.map((tag) => ({
            id: tag.id,
            label: `#${tag.name} (${tag.noteCount})`,
            onSelect: () => notes.setTag(tag.name),
          }))}
          trigger={(props) => (
            <button
              ref={props.ref}
              type="button"
              onClick={props.onClick}
              aria-expanded={props["aria-expanded"]}
              aria-haspopup={props["aria-haspopup"]}
              aria-controls={props["aria-controls"]}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[12.5px] text-ink-dim transition-colors hover:border-line-strong",
                notes.filters.tag && "text-ink",
              )}
            >
              <Tag className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
              <span className="max-w-[120px] truncate">
                {selectedTag ? `#${selectedTag.name}` : "All tags"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
            </button>
          )}
        />
        {notes.filters.tag ? (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 px-2 text-[11.5px]"
            onClick={() => notes.setTag("")}
            icon={<X className="h-3.5 w-3.5" aria-hidden />}
          >
            Clear tag
          </Button>
        ) : null}

        <Dropdown
          align="end"
          width={200}
          items={(["updated", "created", "title"] as NoteSort[]).map((sort) => ({
            id: sort,
            label: SORT_LABELS[sort],
            onSelect: () => notes.setSort(sort),
          }))}
          trigger={(props) => (
            <button
              ref={props.ref}
              type="button"
              onClick={props.onClick}
              aria-expanded={props["aria-expanded"]}
              aria-haspopup={props["aria-haspopup"]}
              aria-controls={props["aria-controls"]}
              className="ml-auto inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[12.5px] text-ink-dim transition-colors hover:border-line-strong"
            >
              {SORT_LABELS[notes.filters.sort]}
              <ChevronDown className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
            </button>
          )}
        />

        {notes.isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-faint" aria-label="Refreshing notes" /> : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-[12px] text-ink-faint">
        <span>
          {notes.status === "ready"
            ? `${notes.total} ${notes.total === 1 ? "note" : "notes"}`
            : "Loading notes…"}
        </span>
        {notes.activeFilterCount > 0 ? (
          <button
            type="button"
            onClick={notes.clearFilters}
            className="inline-flex items-center gap-1 text-[11.5px] text-ink-faint transition-colors hover:text-ink"
          >
            <X className="h-3 w-3" aria-hidden />
            Clear filters
          </button>
        ) : null}
      </div>

      <div className="mt-4">
        {notes.status === "loading" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((row) => (
              <NoteSkeleton key={row} />
            ))}
          </div>
        ) : null}

        {notes.status === "error" ? (
          <EmptyState
            icon={NotebookPen}
            title="Couldn't load your notes"
            description={notes.error ?? "The backend could not be reached."}
            action={
              <Button variant="secondary" onClick={notes.refetch}>
                Try again
              </Button>
            }
          />
        ) : null}

        {notes.status === "ready" && notes.notes.length === 0 ? (
          notes.activeFilterCount > 0 ? (
            <EmptyState
              icon={Search}
              title="No notes match these filters"
              description="Try a different search, category, tag or sort."
              action={
                <Button variant="secondary" onClick={notes.clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={NotebookPen}
              title="Your notebook is empty"
              description="Capture an idea or turn a meeting insight into a searchable note."
              action={
                <Button variant="primary" icon={<Plus className="h-4 w-4" aria-hidden />} onClick={() => openCreate()}>
                  Create your first note
                </Button>
              }
            />
          )
        ) : null}

        {notes.notes.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {notes.notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onView={() => setViewing(note)}
                onEdit={() => setEditing(note)}
                onDelete={() => {
                  setViewing(null);
                  setDeleting(note);
                }}
                onPin={() => void togglePin(note)}
              />
            ))}
          </ul>
        ) : null}

        {notes.hasMore ? (
          <div className="mt-5 flex justify-center">
            <Button variant="secondary" loading={notes.loadingMore} onClick={notes.loadMore}>
              Load more notes
            </Button>
          </div>
        ) : null}
      </div>

      {viewing ? (
        <NoteViewModal
          key={viewing.id}
          note={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => {
            setEditing(viewing);
            setViewing(null);
          }}
          onDelete={() => {
            setDeleting(viewing);
            setViewing(null);
          }}
        />
      ) : null}

      {editing ? (
        <NoteModal
          key={`edit-${editing.id}`}
          note={editing}
          tagSuggestions={tags.tags}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      ) : createOpen ? (
        <NoteModal
          key={`create-${draft?.sourceSegmentId ?? draft?.source ?? "new"}`}
          draft={draft}
          tagSuggestions={tags.tags}
          onClose={() => {
            setCreateOpen(false);
            setDraft(null);
          }}
          onSaved={handleSaved}
        />
      ) : null}

      <DeleteNoteDialog note={deleting} onClose={() => setDeleting(null)} onDeleted={handleDeleted} />
    </div>
  );
}

export default NotebookPage;
