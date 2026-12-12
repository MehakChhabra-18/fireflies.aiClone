"use client";

import { useState } from "react";

import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { MeetingForm, valuesFromMeeting } from "@/components/meetings/MeetingForm";
import type { Meeting, MeetingUpdateInput } from "@/types/meeting";

export interface EditMeetingModalProps {
  meeting: Meeting | null;
  onClose: () => void;
  onUpdate: (meetingId: string, input: MeetingUpdateInput) => Promise<Meeting>;
}

/** Modal wrapper around the shared form, prefilled for an existing meeting. */
export function EditMeetingModal({ meeting, onClose, onUpdate }: EditMeetingModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const toast = useToast();

  const handleClose = () => {
    if (submitting) return;
    setFormError(null);
    onClose();
  };

  const handleSubmit = (input: MeetingUpdateInput) => {
    if (!meeting || submitting) return;
    setSubmitting(true);
    setFormError(null);

    onUpdate(meeting.id, input)
      .then((updated) => {
        toast.success("Meeting updated", `“${updated.title}” was saved.`);
        onClose();
      })
      .catch((error: unknown) => {
        setFormError(error instanceof Error ? error.message : "Something went wrong.");
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <Modal
      open={meeting !== null}
      onClose={handleClose}
      title="Edit meeting"
      description="Update the title, schedule or participants. Changes are saved to the backend."
      size="lg"
    >
      {meeting ? (
        <MeetingForm
          key={meeting.id}
          initialValues={valuesFromMeeting(meeting)}
          submitting={submitting}
          submitLabel="Save changes"
          onSubmit={handleSubmit}
          onCancel={handleClose}
          formError={formError}
          onDirty={() => setFormError(null)}
        />
      ) : null}
    </Modal>
  );
}

export default EditMeetingModal;
