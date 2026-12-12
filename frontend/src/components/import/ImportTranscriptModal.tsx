"use client";

import { CheckCircle2, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { TranscriptDropzone } from "@/components/import/TranscriptDropzone";
import { TranscriptPreviewPanel } from "@/components/import/TranscriptPreviewPanel";
import { transcriptsApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatMeetingDate } from "@/lib/format";
import {
  loadTranscriptFile,
  parseParticipantLines,
  TranscriptFileError,
  type LoadedTranscriptFile,
} from "@/lib/transcriptFile";
import type { TranscriptFormat, TranscriptImportResult, TranscriptPreview } from "@/types/transcript";

const FORM_ID = "import-transcript-form";

type Source = "file" | "paste";

type FieldErrors = Partial<Record<"title" | "startsAt" | "duration" | "content", string>>;

const fieldBase =
  "w-full rounded-lg border px-3 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60 disabled:opacity-60";

function fieldClass(invalid: boolean, extra?: string): string {
  return cn(fieldBase, "h-9", invalid ? "border-danger/60 bg-danger/[0.04]" : "border-line bg-surface", extra);
}

const formatOptions: { value: TranscriptFormat; label: string }[] = [
  { value: "auto", label: "Detect automatically" },
  { value: "txt", label: "Plain text (Speaker: text)" },
  { value: "vtt", label: "WebVTT (.vtt)" },
  { value: "json", label: "JSON (segments list)" },
];

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function Field({ label, htmlFor, error, children }: { label: string; htmlFor: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[12px] font-medium text-ink-dim">
        {label}
      </label>
      {children}
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}
    </div>
  );
}

export interface ImportTranscriptModalProps {
  open: boolean;
  onClose: () => void;
  onImported?: (result: TranscriptImportResult) => void;
}

/** Create a meeting from a transcript: upload or paste, preview, then import. */
export function ImportTranscriptModal({ open, onClose, onImported }: ImportTranscriptModalProps) {
  if (!open) return null;
  return <ImportTranscriptDialog onClose={onClose} onImported={onImported} />;
}

function ImportTranscriptDialog({ onClose, onImported }: Omit<ImportTranscriptModalProps, "open">) {
  const router = useRouter();
  const toast = useToast();

  const [source, setSource] = useState<Source>("file");
  const [file, setFile] = useState<LoadedTranscriptFile | null>(null);
  const [pasted, setPasted] = useState("");
  const [format, setFormat] = useState<TranscriptFormat>("auto");
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [duration, setDuration] = useState("30");
  const [participantsText, setParticipantsText] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [fileError, setFileError] = useState<string | null>(null);
  const [preview, setPreview] = useState<TranscriptPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<TranscriptImportResult | null>(null);

  const content = source === "file" ? (file?.content ?? "") : pasted;
  const busy = importing || previewing;

  const resetPreview = () => {
    setPreview(null);
    setPreviewError(null);
  };

  const handleFile = (selected: File) => {
    setFileError(null);
    loadTranscriptFile(selected)
      .then((loaded) => {
        setFile(loaded);
        setFormat(loaded.format);
        setErrors((current) => ({ ...current, content: undefined }));
        resetPreview();
      })
      .catch((error: unknown) => {
        setFileError(error instanceof TranscriptFileError ? error.message : "That file could not be read.");
      });
  };

  const buildDurationMinutes = (): number | null | "invalid" => {
    const trimmed = duration.trim();
    if (!trimmed) return null;
    const value = Number(trimmed);
    return Number.isInteger(value) && value >= 1 && value <= 1440 ? value : "invalid";
  };

  const handlePreview = () => {
    const minutes = buildDurationMinutes();
    if (!content.trim()) {
      setErrors((current) => ({ ...current, content: "Choose a file or paste a transcript first." }));
      return;
    }
    if (minutes === "invalid") {
      setErrors((current) => ({ ...current, duration: "Duration must be a whole number of minutes (1–1440)." }));
      return;
    }

    setPreviewing(true);
    setPreviewError(null);
    transcriptsApi
      .preview({ format, content, durationMinutes: minutes })
      .then((parsed) => {
        setPreview(parsed);
        if (!title.trim() && parsed.title) setTitle(parsed.title);
      })
      .catch((error: unknown) => {
        setPreview(null);
        setPreviewError(messageOf(error, "The transcript could not be read."));
      })
      .finally(() => setPreviewing(false));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!title.trim()) next.title = "Give the meeting a title.";
    if (!startsAt) next.startsAt = "Pick the meeting date and time.";
    if (buildDurationMinutes() === "invalid") next.duration = "Duration must be a whole number of minutes (1–1440).";
    if (!content.trim()) next.content = "Choose a file or paste a transcript.";
    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || result) return;

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const minutes = buildDurationMinutes();
    setImporting(true);
    setSubmitError(null);
    transcriptsApi
      .import({
        title: title.trim(),
        startsAt: startsAt.length === 16 ? `${startsAt}:00` : startsAt,
        durationMinutes: typeof minutes === "number" ? minutes : null,
        participants: parseParticipantLines(participantsText),
        format,
        content,
      })
      .then((imported) => {
        setResult(imported);
        onImported?.(imported);
        toast.success("Transcript imported", `"${imported.meeting.title}" is in your library.`);
      })
      .catch((error: unknown) => {
        setSubmitError(messageOf(error, "The transcript could not be imported."));
      })
      .finally(() => setImporting(false));
  };

  const handleOpenMeeting = () => {
    if (!result) return;
    onClose();
    router.push(`/meetings/${result.meeting.id}`);
  };

  const close = () => {
    if (importing) return;
    onClose();
  };

  if (result) {
    return (
      <Modal
        open
        onClose={close}
        title="Transcript imported"
        description="The meeting, transcript and participants are saved. AI summaries are optional and can be generated from the meeting page."
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Done
            </Button>
            <Button variant="primary" icon={<ExternalLink className="h-4 w-4" aria-hidden />} onClick={handleOpenMeeting}>
              Open meeting
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-success/30 bg-success/10 px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-ink">{result.meeting.title}</p>
              <p className="mt-0.5 text-[12px] text-ink-faint">{formatMeetingDate(result.meeting.startsAt)}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-[12.5px] sm:grid-cols-4">
            <div className="rounded-md border border-line bg-surface px-3 py-2">
              <dt className="text-ink-faint">Turns</dt>
              <dd className="mt-0.5 text-base font-semibold text-ink">{result.importSummary.segmentCount}</dd>
            </div>
            <div className="rounded-md border border-line bg-surface px-3 py-2">
              <dt className="text-ink-faint">Speakers</dt>
              <dd className="mt-0.5 text-base font-semibold text-ink">{result.importSummary.speakerCount}</dd>
            </div>
            <div className="rounded-md border border-line bg-surface px-3 py-2">
              <dt className="text-ink-faint">New people</dt>
              <dd className="mt-0.5 text-base font-semibold text-ink">{result.importSummary.participantsCreated}</dd>
            </div>
            <div className="rounded-md border border-line bg-surface px-3 py-2">
              <dt className="text-ink-faint">Reused</dt>
              <dd className="mt-0.5 text-base font-semibold text-ink">{result.importSummary.participantsReused}</dd>
            </div>
          </dl>
          {result.importSummary.warnings.length > 0 ? (
            <ul className="space-y-1 text-[12.5px] text-warning">
              {result.importSummary.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={close}
      title="Import transcript"
      description="Upload a .txt, .vtt or .json transcript, or paste the text. Nothing is saved until you import."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={importing}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={handlePreview} loading={previewing} disabled={importing}>
            Preview
          </Button>
          <Button type="submit" form={FORM_ID} variant="primary" loading={importing} disabled={previewing}>
            Import meeting
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="max-h-[68vh] space-y-5 overflow-y-auto pr-1">
        {submitError ? (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] leading-relaxed text-danger">
            {submitError}
          </p>
        ) : null}

        <div className="space-y-2">
          <div role="group" aria-label="Transcript source" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
            {(
              [
                ["file", "Upload file"],
                ["paste", "Paste text"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={source === value}
                disabled={busy}
                onClick={() => {
                  setSource(value);
                  resetPreview();
                }}
                className={cn(
                  "h-7 rounded-md px-3 text-[12.5px] font-medium transition-colors disabled:opacity-60",
                  source === value ? "bg-elevated text-ink shadow-sm" : "text-ink-faint hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {source === "file" ? (
            <>
              <TranscriptDropzone
                fileName={file?.name ?? null}
                disabled={busy}
                onFile={handleFile}
                onClear={() => {
                  setFile(null);
                  resetPreview();
                }}
              />
              {fileError ? <p role="alert" className="text-[12px] text-danger">{fileError}</p> : null}
            </>
          ) : (
            <Field label="Transcript text" htmlFor="paste-transcript" error={errors.content}>
              <textarea
                id="paste-transcript"
                value={pasted}
                disabled={busy}
                rows={8}
                onChange={(event) => {
                  setPasted(event.target.value);
                  resetPreview();
                  setErrors((current) => ({ ...current, content: undefined }));
                }}
                placeholder={"Priya Nair: Let's review the sprint.\nDaniel Okafor: Payments is the main risk."}
                className={cn(fieldBase, "resize-y py-2 font-mono text-[12.5px] leading-relaxed", errors.content ? "border-danger/60 bg-danger/[0.04]" : "border-line bg-surface")}
              />
            </Field>
          )}
          {source === "file" && errors.content ? <p className="text-[12px] text-danger">{errors.content}</p> : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Meeting title" htmlFor="import-title" error={errors.title}>
            <input
              id="import-title"
              value={title}
              disabled={busy}
              maxLength={255}
              placeholder="e.g. Sprint review"
              onChange={(event) => {
                setTitle(event.target.value);
                setErrors((current) => ({ ...current, title: undefined }));
              }}
              className={fieldClass(Boolean(errors.title))}
            />
          </Field>
          <Field label="Format" htmlFor="import-format">
            <select
              id="import-format"
              value={format}
              disabled={busy}
              onChange={(event) => {
                const next = formatOptions.find((option) => option.value === event.target.value);
                if (next) {
                  setFormat(next.value);
                  resetPreview();
                }
              }}
              className={fieldClass(false)}
            >
              {formatOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date and time" htmlFor="import-starts" error={errors.startsAt}>
            <input
              id="import-starts"
              type="datetime-local"
              value={startsAt}
              disabled={busy}
              onChange={(event) => {
                setStartsAt(event.target.value);
                setErrors((current) => ({ ...current, startsAt: undefined }));
              }}
              className={fieldClass(Boolean(errors.startsAt))}
            />
          </Field>
          <Field label="Duration (minutes)" htmlFor="import-duration" error={errors.duration}>
            <input
              id="import-duration"
              inputMode="numeric"
              value={duration}
              disabled={busy}
              onChange={(event) => {
                setDuration(event.target.value);
                setErrors((current) => ({ ...current, duration: undefined }));
              }}
              className={fieldClass(Boolean(errors.duration))}
            />
          </Field>
        </div>

        <Field label="Participants (optional, one per line)" htmlFor="import-participants">
          <textarea
            id="import-participants"
            value={participantsText}
            disabled={busy}
            rows={3}
            placeholder={"Priya Nair <priya@company.com>\nDaniel Okafor"}
            onChange={(event) => setParticipantsText(event.target.value)}
            className={cn(fieldBase, "resize-y border-line bg-surface py-2 text-[13px] leading-relaxed")}
          />
        </Field>
        <p className="-mt-3 text-[12px] text-ink-faint">
          Speakers in the transcript are added automatically. Existing people are matched by email or name.
        </p>

        {previewError ? (
          <p role="alert" className="text-[12.5px] leading-relaxed text-danger">
            {previewError}
          </p>
        ) : null}
        {preview ? <TranscriptPreviewPanel preview={preview} /> : null}
      </form>
    </Modal>
  );
}

export default ImportTranscriptModal;
