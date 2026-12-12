"use client";

import { useState } from "react";

import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { MeetingForm } from "@/components/meetings/MeetingForm";
import type { Meeting, MeetingCreateInput } from "@/types/meeting";

export interface CreateMeetingModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: MeetingCreateInput) => Promise<Meeting>;
}

/** Modal wrapper around the shared form for creating a meeting. */
export function CreateMeetingModal({ open, onClose, onCreate }: CreateMeetingModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const toast = useToast();

  const handleClose = () => {
    if (submitting) return;
    setFormError(null);
    onClose();
  };

  const handleSubmit = (input: MeetingCreateInput) => {
    if (submitting) return;
    setSubmitting(true);
    setFormError(null);

    onCreate(input)
      .then((created) => {
        toast.success("Meeting created", `“${created.title}” was added to your library.`);
        onClose();
      })
      .catch((error: unknown) => {
        setFormError(error instanceof Error ? error.message : "Something went wrong.");
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create meeting"
      description="Add a meeting with its basic details. You can attach a transcript or recording from the meeting page afterwards."
      size="lg"
    >
      <MeetingForm
        submitting={submitting}
        submitLabel="Create meeting"
        onSubmit={handleSubmit}
        onCancel={handleClose}
        formError={formError}
        onDirty={() => setFormError(null)}
      />
    </Modal>
  );
}

export default CreateMeetingModal;
