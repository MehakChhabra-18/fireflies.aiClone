"use client";

import { Pin, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { MeetingSelector } from "@/components/notebook/MeetingSelector";
import { RichTextEditor } from "@/components/notebook/RichTextEditor";
import { TagInput } from "@/components/notebook/TagInput";
import { notesApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Note, NoteDraft, NoteMeeting, NoteSource, NoteTagCount } from "@/types/note";

export interface NoteModalProps {
  note?: Note | null;
  draft?: NoteDraft | null;
  tagSuggestions?: NoteTagCount[];
  onClose: () => void;
  onSaved: (note: Note) => void;
}

export function NoteModal({ note = null, draft = null, tagSuggestions = [], onClose, onSaved }: NoteModalProps) {
  return <NoteEditor note={note} draft={draft} tagSuggestions={tagSuggestions} onClose={onClose} onSaved={onSaved} />;
}

function NoteEditor({
  note,
  draft,
  tagSuggestions,
  onClose,
  onSaved,
}: {
  note: Note | null;
  draft: NoteDraft | null;
  tagSuggestions: NoteTagCount[];
  onClose: () => void;
  onSaved: (note: Note) => void;
}) {
  const toast = useToast();
  const [title, setTitle] = useState(note?.title ?? draft?.title ?? "");
  const [content, setContent] = useState(note?.content ?? draft?.content ?? "");
  const [meeting, setMeeting] = useState<NoteMeeting | null>(
    note?.meeting ?? draft?.meeting ?? null,
  );
  const [tags, setTags] = useState<string[]>(
    note?.tags.map((tag) => tag.name) ?? draft?.tags ?? [],
  );
  const [pinned, setPinned] = useState(note?.isPinned ?? false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const baseSource: NoteSource = note?.source ?? draft?.source ?? "manual";
  const source: NoteSource = meeting
    ? baseSource === "manual"
      ? "meeting"
      : baseSource
    : baseSource === "meeting"
      ? "manual"
      : baseSource;

  const sourceBadge =
    source === "summary"
      ? "From AI summary"
      : source === "transcript"
        ? "From transcript"
        : null;

  const requestClose = () => {
    if (saving) return;
    if (dirty && !window.confirm("Discard unsaved changes?")) return;
    onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!title.trim()) {
      setError("Give the note a title.");
      return;
    }

    setSaving(true);
    setError(null);
    const payload = {
      title: title.trim(),
      content,
      meetingId: meeting?.id ?? null,
      isPinned: pinned,
      tags,
      source,
      sourceSegmentId: meeting ? (note?.sourceSegmentId ?? draft?.sourceSegmentId ?? null) : null,
      sourceStartSeconds: meeting
        ? (note?.sourceStartSeconds ?? draft?.sourceStartSeconds ?? null)
        : null,
    };

    try {
      const saved = note
        ? await notesApi.update(note.id, payload)
        : await notesApi.create(payload);
      setDirty(false);
      onSaved(saved);
      toast.success(note ? "Note updated" : "Note created", `"${saved.title}" is saved.`);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "The note could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={requestClose}
      title={note ? "Edit note" : "New note"}
      description={
        note
          ? "Update the note, tags or meeting link."
          : "Capture an idea or meeting insight. Rich formatting is saved with the note."
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={requestClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="note-form" loading={saving}>
            {note ? "Save changes" : "Create note"}
          </Button>
        </>
      }
    >
      <form id="note-form" onSubmit={submit} noValidate className="max-h-[68vh] space-y-4 overflow-y-auto pr-1">
        {error ? (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
            {error}
          </p>
        ) : null}

        <div>
          <label htmlFor="note-title" className="block text-[12.5px] font-medium text-ink-dim">
            Title
          </label>
          <input
            id="note-title"
            value={title}
            maxLength={255}
            autoFocus
            onChange={(event) => {
              setTitle(event.target.value);
              setDirty(true);
              setError(null);
            }}
            placeholder="e.g. Follow-ups from the design review"
            className="mt-1.5 h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60"
          />
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="note-content" className="text-[12.5px] font-medium text-ink-dim">
              Content
            </label>
            {sourceBadge ? <Badge tone="warning">{sourceBadge}</Badge> : null}
          </div>
          <RichTextEditor
            initialHtml={content}
            onChange={(html) => {
              setContent(html);
              setDirty(true);
            }}
            placeholder="Write an idea, decision, quote or follow-up…"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="note-meeting" className="block text-[12.5px] font-medium text-ink-dim">
              Linked meeting <span className="font-normal text-ink-faint">(optional)</span>
            </label>
            <div className="mt-1.5">
              <MeetingSelector
                id="note-meeting"
                value={meeting}
                onChange={(next) => {
                  setMeeting(next);
                  setDirty(true);
                }}
                disabled={saving}
              />
            </div>
          </div>
          <div>
            <label htmlFor="note-tags" className="block text-[12.5px] font-medium text-ink-dim">
              Tags <span className="font-normal text-ink-faint">(optional)</span>
            </label>
            <div className="mt-1.5">
              <TagInput
                id="note-tags"
                value={tags}
                suggestions={tagSuggestions}
                onChange={(next) => {
                  setTags(next);
                  setDirty(true);
                }}
                disabled={saving}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          aria-pressed={pinned}
          onClick={() => {
            setPinned((value) => !value);
            setDirty(true);
          }}
          disabled={saving}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12.5px] transition-colors",
            pinned
              ? "border-accent/40 bg-accent-soft text-accent-ink"
              : "border-line bg-surface text-ink-faint hover:border-line-strong hover:text-ink",
          )}
        >
          <Pin className="h-3.5 w-3.5" aria-hidden />
          {pinned ? "Pinned to top" : "Pin this note"}
        </button>

        <p className="flex items-center gap-1.5 text-[11px] text-ink-faint">
          <Sparkles className="h-3 w-3" aria-hidden />
          Content is sanitized on the backend; meeting links and transcript timestamps are preserved.
        </p>
      </form>
    </Modal>
  );
}

export default NoteModal;
