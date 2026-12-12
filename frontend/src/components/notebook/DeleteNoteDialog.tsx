"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { notesApi } from "@/lib/api";
import type { Note } from "@/types/note";

export interface DeleteNoteDialogProps {
  note: Note | null;
  onClose: () => void;
  onDeleted: (noteId: string) => void;
}

/** Confirmation modal for the permanent note deletion. */
export function DeleteNoteDialog({ note, onClose, onDeleted }: DeleteNoteDialogProps) {
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!note) return null;

  const remove = async () => {
    setDeleting(true);
    setError(null);
    try {
      await notesApi.remove(note.id);
      toast.success("Note deleted", `"${note.title}" was removed.`);
      onDeleted(note.id);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "The note could not be deleted.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Delete note?"
      description={note.title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={deleting}
            icon={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
            onClick={() => void remove()}
          >
            Delete note
          </Button>
        </>
      }
    >
      <p className="text-[13px] leading-relaxed text-ink-dim">
        This permanently deletes the note and its tags. The linked meeting is not affected.
      </p>
      {error ? (
        <p role="alert" className="mt-3 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}

export default DeleteNoteDialog;
