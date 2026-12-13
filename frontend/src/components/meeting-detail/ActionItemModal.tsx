"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import type { ActionItem, ActionItemStatus, Participant } from "@/types/meeting";

const FORM_ID = "action-item-form";

const STATUS_OPTIONS: ActionItemStatus[] = ["open", "in_progress", "done"];
const STATUS_LABELS: Record<ActionItemStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  done: "Done",
};

export interface ActionItemFormValues {
  title: string;
  description: string;
  /** Empty string means unassigned. */
  assigneeId: string;
  /** YYYY-MM-DD, or empty for no due date. */
  dueDate: string;
  status: ActionItemStatus;
}

export interface ActionItemModalProps {
  /** Task being edited, or null to add a new one. */
  item: ActionItem | null;
  participants: Participant[];
  onClose: () => void;
  onSave: (values: ActionItemFormValues) => Promise<void>;
  /** Present only while editing; deletes the item after an inline confirmation. */
  onDelete?: () => Promise<void>;
}

const fieldClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint hover:border-line-strong focus:border-accent/60";

function valuesFrom(item: ActionItem | null): ActionItemFormValues {
  return {
    title: item?.title ?? "",
    description: item?.description ?? "",
    assigneeId: item?.assigneeId ?? "",
    dueDate: item?.dueDate ?? "",
    status: item?.status ?? "open",
  };
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[12px] font-medium text-ink-dim">
        {label}
      </label>
      {children}
    </div>
  );
}

/**
 * Add or edit one action item. Mounted only while open, so every opening
 * starts from a fresh form.
 */
export function ActionItemModal({
  item,
  participants,
  onClose,
  onSave,
  onDelete,
}: ActionItemModalProps) {
  const [values, setValues] = useState<ActionItemFormValues>(() => valuesFrom(item));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ids = {
    title: useId(),
    description: useId(),
    assignee: useId(),
    dueDate: useId(),
    status: useId(),
  };

  const titleMissing = values.title.trim().length === 0;

  const update = <K extends keyof ActionItemFormValues>(key: K, value: ActionItemFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setFormError(null);
  };

  const handleClose = () => {
    if (saving || deleting) return;
    onClose();
  };

  const handleDelete = () => {
    if (!onDelete || deleting) return;
    setDeleting(true);
    setFormError(null);
    onDelete()
      .then(() => onClose())
      .catch((error: unknown) => {
        setFormError(
          error instanceof Error ? error.message : "Could not delete the action item.",
        );
        setConfirmingDelete(false);
      })
      .finally(() => setDeleting(false));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    if (titleMissing || saving) return;

    setSaving(true);
    setFormError(null);
    onSave(values)
      .then(() => onClose())
      .catch((error: unknown) => {
        setFormError(error instanceof Error ? error.message : "Could not save the action item.");
      })
      .finally(() => setSaving(false));
  };

  return (
    <Modal
      open
      onClose={handleClose}
      title={item ? "Edit action item" : "New action item"}
      description={
        item
          ? "Changes save straight to this meeting's action items."
          : "Add a task for this meeting. Assign it to a participant if one owns it."
      }
      footer={
        confirmingDelete && item && onDelete ? (
          <>
            <span className="mr-auto text-[12px] text-ink-dim">Delete this item?</span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmingDelete(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={deleting} onClick={handleDelete}>
              Delete
            </Button>
          </>
        ) : (
          <>
            {item && onDelete ? (
              <Button
                variant="ghost"
                className="mr-auto text-danger hover:bg-danger/10"
                onClick={() => setConfirmingDelete(true)}
                disabled={saving}
              >
                Delete
              </Button>
            ) : null}
            <Button variant="secondary" onClick={handleClose} disabled={saving || deleting}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID} variant="primary" loading={saving}>
              {item ? "Save changes" : "Add action item"}
            </Button>
          </>
        )
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
            {formError}
          </p>
        ) : null}

        <Field label="Title" htmlFor={ids.title}>
          <input
            id={ids.title}
            value={values.title}
            maxLength={255}
            placeholder="e.g. Send the revised pricing deck"
            onChange={(event) => update("title", event.target.value)}
            aria-invalid={submitted && titleMissing}
            aria-describedby={submitted && titleMissing ? `${ids.title}-error` : undefined}
            className={fieldClass}
          />
          {submitted && titleMissing ? (
            <p id={`${ids.title}-error`} className="text-[12px] text-danger">
              Give the task a title.
            </p>
          ) : null}
        </Field>

        <Field label="Description" htmlFor={ids.description}>
          <textarea
            id={ids.description}
            value={values.description}
            rows={3}
            maxLength={2000}
            placeholder="Optional context"
            onChange={(event) => update("description", event.target.value)}
            className={`${fieldClass} resize-y`}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Assignee" htmlFor={ids.assignee}>
            <select
              id={ids.assignee}
              value={values.assigneeId}
              onChange={(event) => update("assigneeId", event.target.value)}
              className={fieldClass}
            >
              <option value="">Unassigned</option>
              {participants.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Due date" htmlFor={ids.dueDate}>
            <input
              id={ids.dueDate}
              type="date"
              value={values.dueDate}
              onChange={(event) => update("dueDate", event.target.value)}
              className={fieldClass}
            />
          </Field>
        </div>

        <Field label="Status" htmlFor={ids.status}>
          <select
            id={ids.status}
            value={values.status}
            onChange={(event) => {
              const next = STATUS_OPTIONS.find((status) => status === event.target.value);
              if (next) update("status", next);
            }}
            className={fieldClass}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>
      </form>
    </Modal>
  );
}

export default ActionItemModal;
