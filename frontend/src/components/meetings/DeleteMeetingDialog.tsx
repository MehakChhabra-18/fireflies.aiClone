"use client";

import { useState } from "react";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import type { Meeting } from "@/types/meeting";

export interface DeleteMeetingDialogProps {
  /** Meeting to remove, or `null` when the dialog is closed. */
  meeting: Meeting | null;
  onClose: () => void;
  onDelete: (meetingId: string) => Promise<void>;
}

/** Confirmation dialog for deleting a meeting and everything under it. */
export function DeleteMeetingDialog({ meeting, onClose, onDelete }: DeleteMeetingDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const handleClose = () => {
    if (deleting) return;
    setError(null);
    onClose();
  };

  const handleDelete = () => {
    if (!meeting || deleting) return;
    setDeleting(true);
    setError(null);

    onDelete(meeting.id)
      .then(() => {
        toast.success("Meeting deleted", `“${meeting.title}” was removed from your library.`);
        onClose();
      })
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Something went wrong.");
      })
      .finally(() => setDeleting(false));
  };

  return (
    <Modal
      open={meeting !== null}
      onClose={handleClose}
      title="Delete meeting"
      description={
        meeting
          ? `“${meeting.title}” and its transcript, summary and action items will be permanently removed. This can't be undone.`
          : undefined
      }
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>
            Delete meeting
          </Button>
        </>
      }
    >
      {error ? (
        <p role="alert" className="text-[12.5px] leading-relaxed text-danger">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}

export default DeleteMeetingDialog;
