"use client";

import { Plus, Trash2 } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/common/Button";
import { cn } from "@/lib/cn";
import type { Meeting, MeetingCreateInput } from "@/types/meeting";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ParticipantDraft {
  name: string;
  email: string;
}

export interface MeetingFormValues {
  title: string;
  description: string;
  /** `datetime-local` value, e.g. `2026-12-11T11:30`. */
  startsAt: string;
  durationMinutes: string;
  participants: ParticipantDraft[];
}

export const EMPTY_MEETING_VALUES: MeetingFormValues = {
  title: "",
  description: "",
  startsAt: "",
  durationMinutes: "30",
  participants: [{ name: "", email: "" }],
};

/** Maps an existing meeting onto the editable form shape. */
export function valuesFromMeeting(meeting: Meeting): MeetingFormValues {
  return {
    title: meeting.title,
    description: meeting.description ?? "",
    startsAt: meeting.startsAt.slice(0, 16),
    durationMinutes: String(meeting.durationMinutes),
    participants: meeting.participants.map((person) => ({
      name: person.name,
      email: person.email,
    })),
  };
}

type FieldErrors = Record<string, string>;

function validate(values: MeetingFormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.title.trim()) {
    errors.title = "Add a title so the meeting is easy to find later.";
  } else if (values.title.trim().length > 255) {
    errors.title = "Keep the title under 255 characters.";
  }

  if (!values.startsAt) {
    errors.startsAt = "Pick a date and time.";
  } else if (Number.isNaN(new Date(values.startsAt).getTime())) {
    errors.startsAt = "That date doesn't look right.";
  }

  const duration = Number(values.durationMinutes);
  if (values.durationMinutes.trim() === "" || !Number.isFinite(duration)) {
    errors.durationMinutes = "Enter the length in minutes.";
  } else if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {
    errors.durationMinutes = "Use a whole number between 1 and 1440.";
  }

  if (values.participants.length === 0) {
    errors.participants = "Add at least one participant.";
  }
  values.participants.forEach((person, index) => {
    if (!person.name.trim()) {
      errors[`participant.${index}.name`] = "Name is required.";
    }
    if (!person.email.trim()) {
      errors[`participant.${index}.email`] = "Email is required.";
    } else if (!EMAIL_PATTERN.test(person.email.trim())) {
      errors[`participant.${index}.email`] = "Enter a valid email address.";
    }
  });

  return errors;
}

function buildInput(values: MeetingFormValues): MeetingCreateInput {
  return {
    title: values.title.trim(),
    description: values.description.trim() || null,
    startsAt: values.startsAt,
    durationMinutes: Number(values.durationMinutes),
    participants: values.participants.map((person) => ({
      name: person.name.trim(),
      email: person.email.trim().toLowerCase(),
    })),
  };
}

const inputBase =
  "w-full rounded-lg border px-3 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60";

const inputHeight = "h-9";

function fieldClass(invalid: boolean, extra?: string): string {
  return cn(
    inputBase,
    inputHeight,
    invalid ? "border-danger/60 bg-danger/[0.04]" : "border-line bg-surface",
    extra,
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

function Field({ label, htmlFor, required, hint, error, children }: FieldProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-[12.5px] font-medium text-ink-dim">
          {label}
          {required ? (
            <span className="ml-0.5 text-danger" aria-hidden>
              *
            </span>
          ) : null}
        </label>
        {hint ? <span className="text-[11.5px] text-ink-faint">{hint}</span> : null}
      </div>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p className="mt-1 text-[12px] text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface MeetingFormProps {
  initialValues?: MeetingFormValues;
  submitting: boolean;
  submitLabel: string;
  onSubmit: (input: MeetingCreateInput) => void;
  onCancel: () => void;
  /** Server-reported failure rendered above the actions. */
  formError?: string | null;
  /** Called on every edit so the caller can clear a stale server error. */
  onDirty?: () => void;
}

/** Title, description, schedule and participant rows with validation. */
export function MeetingForm({
  initialValues,
  submitting,
  submitLabel,
  onSubmit,
  onCancel,
  formError,
  onDirty,
}: MeetingFormProps) {
  const baseId = useId();
  const [values, setValues] = useState<MeetingFormValues>(
    initialValues ?? EMPTY_MEETING_VALUES,
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  const update = (patch: Partial<MeetingFormValues>, clearedKeys: string[] = []) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      if (clearedKeys.length === 0 && Object.keys(current).length === 0) return current;
      const next = { ...current };
      for (const key of clearedKeys) delete next[key];
      return next;
    });
    onDirty?.();
  };

  const updateParticipant = (index: number, patch: Partial<ParticipantDraft>) => {
    setValues((current) => ({
      ...current,
      participants: current.participants.map((person, position) =>
        position === index ? { ...person, ...patch } : person,
      ),
    }));
    setErrors((current) => {
      if (Object.keys(current).length === 0) return current;
      const next = { ...current };
      delete next[`participant.${index}.name`];
      delete next[`participant.${index}.email`];
      return next;
    });
    onDirty?.();
  };

  const addParticipant = () => {
    setValues((current) => ({
      ...current,
      participants: [...current.participants, { name: "", email: "" }],
    }));
    onDirty?.();
  };

  const removeParticipant = (index: number) => {
    setValues((current) => ({
      ...current,
      participants: current.participants.filter((_, position) => position !== index),
    }));
    // Row indexes shift, so drop every participant error and re-check on submit.
    setErrors((current) => {
      const next: FieldErrors = {};
      for (const [key, value] of Object.entries(current)) {
        if (!key.startsWith("participant.")) next[key] = value;
      }
      return next;
    });
    onDirty?.();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSubmit(buildInput(values));
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="space-y-4">
        <Field label="Title" htmlFor={`${baseId}-title`} required error={errors.title}>
          <input
            id={`${baseId}-title`}
            type="text"
            maxLength={255}
            autoComplete="off"
            placeholder="Sprint planning — checkout sprint"
            value={values.title}
            onChange={(event) => update({ title: event.target.value }, ["title"])}
            className={fieldClass(Boolean(errors.title))}
          />
        </Field>

        <Field
          label="Description"
          htmlFor={`${baseId}-description`}
          hint="Optional"
        >
          <textarea
            id={`${baseId}-description`}
            rows={3}
            placeholder="What is this meeting about?"
            value={values.description}
            onChange={(event) => update({ description: event.target.value })}
            className={fieldClass(false, "h-auto resize-none py-2 leading-relaxed")}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Date and time"
            htmlFor={`${baseId}-starts`}
            required
            error={errors.startsAt}
          >
            <input
              id={`${baseId}-starts`}
              type="datetime-local"
              value={values.startsAt}
              onChange={(event) => update({ startsAt: event.target.value }, ["startsAt"])}
              className={fieldClass(Boolean(errors.startsAt))}
            />
          </Field>

          <Field
            label="Duration"
            htmlFor={`${baseId}-duration`}
            hint="minutes"
            required
            error={errors.durationMinutes}
          >
            <input
              id={`${baseId}-duration`}
              type="number"
              min={1}
              max={1440}
              step={1}
              inputMode="numeric"
              value={values.durationMinutes}
              onChange={(event) =>
                update({ durationMinutes: event.target.value }, ["durationMinutes"])
              }
              className={fieldClass(Boolean(errors.durationMinutes))}
            />
          </Field>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-ink-dim">
              Participants
              <span className="ml-0.5 text-danger" aria-hidden>
                *
              </span>
            </span>
            <button
              type="button"
              onClick={addParticipant}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12.5px] text-accent-ink transition-colors hover:bg-accent-soft"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              Add participant
            </button>
          </div>

          <div className="mt-2 space-y-2">
            {values.participants.map((person, index) => {
              const nameError = errors[`participant.${index}.name`];
              const emailError = errors[`participant.${index}.email`];
              return (
                <div
                  key={index}
                  className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_36px]"
                >
                  <div>
                    <input
                      type="text"
                      autoComplete="off"
                      placeholder="Full name"
                      aria-label={`Participant ${index + 1} name`}
                      value={person.name}
                      onChange={(event) =>
                        updateParticipant(index, { name: event.target.value })
                      }
                      className={fieldClass(Boolean(nameError))}
                    />
                    {nameError ? (
                      <p className="mt-1 text-[12px] text-danger" role="alert">
                        {nameError}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <input
                      type="email"
                      autoComplete="off"
                      placeholder="name@company.com"
                      aria-label={`Participant ${index + 1} email`}
                      value={person.email}
                      onChange={(event) =>
                        updateParticipant(index, { email: event.target.value })
                      }
                      className={fieldClass(Boolean(emailError))}
                    />
                    {emailError ? (
                      <p className="mt-1 text-[12px] text-danger" role="alert">
                        {emailError}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeParticipant(index)}
                    disabled={values.participants.length === 1}
                    aria-label={`Remove participant ${index + 1}`}
                    className="flex h-9 w-9 items-center justify-center justify-self-start rounded-lg border border-line text-ink-faint transition-colors hover:border-danger/40 hover:text-danger disabled:opacity-40 sm:justify-self-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>

          {errors.participants ? (
            <p className="mt-1.5 text-[12px] text-danger" role="alert">
              {errors.participants}
            </p>
          ) : null}
        </div>

        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] leading-relaxed text-danger"
          >
            {formError}
          </div>
        ) : null}
      </div>

      <div className="-mx-5 -mb-4 mt-5 flex items-center justify-end gap-2 border-t border-line bg-surface/60 px-5 py-3.5">
        <Button variant="secondary" type="button" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default MeetingForm;
