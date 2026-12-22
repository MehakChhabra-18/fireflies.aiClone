"use client";

import { CheckCircle2, ExternalLink, FileAudio, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { TranscriptDropzone } from "@/components/import/TranscriptDropzone";
import { TranscriptPreviewPanel } from "@/components/import/TranscriptPreviewPanel";
import { meetingsApi, transcriptsApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatMeetingDate } from "@/lib/format";
import {
  loadTranscriptFile,
  parseParticipantLines,
  TranscriptFileError,
  type LoadedTranscriptFile,
} from "@/lib/transcriptFile";
import type { Meeting } from "@/types/meeting";
import type {
  ImportSummary,
  TranscriptFormat,
  TranscriptPreview,
} from "@/types/transcript";

const FORM_ID = "import-transcript-form";
const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
type Source = "file" | "paste";
type Result = { meeting: Meeting; importSummary: ImportSummary | null; hadTranscript: boolean };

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
  onImported?: (meeting: Meeting) => void;
  /** A recording chosen from the Uploads drop zone. */
  initialAudio?: File | null;
  /** Open on the file drop zone or the paste-text tab. */
  initialSource?: "file" | "paste";
}

/** Create a meeting from a transcript and/or recording: choose, preview, then import. */
export function ImportTranscriptModal({
  open,
  onClose,
  onImported,
  initialAudio = null,
  initialSource = "file",
}: ImportTranscriptModalProps) {
  if (!open) return null;
  return (
    <ImportTranscriptDialog
      onClose={onClose}
      onImported={onImported}
      initialAudio={initialAudio}
      initialSource={initialSource}
    />
  );
}

function ImportTranscriptDialog({
  onClose,
  onImported,
  initialAudio = null,
  initialSource = "file",
}: Omit<ImportTranscriptModalProps, "open">) {
  const router = useRouter();
  const toast = useToast();

  const [source, setSource] = useState<Source>(initialSource);
  const [file, setFile] = useState<LoadedTranscriptFile | null>(null);
  const [pasted, setPasted] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(initialAudio);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [format, setFormat] = useState<TranscriptFormat>("auto");
  const [title, setTitle] = useState(
    initialAudio ? initialAudio.name.replace(/\.[^.]+$/, "") : "",
  );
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
  const [result, setResult] = useState<Result | null>(null);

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

  const handleAudio = (selected: File) => {
    setAudioError(null);
    const extension = selected.name.split(".").pop()?.toLowerCase();
    if (extension !== "mp3" && extension !== "wav") {
      setAudioError("Choose an MP3 or WAV recording.");
      return;
    }
    if (selected.size === 0) {
      setAudioError("The recording file is empty.");
      return;
    }
    if (selected.size > MAX_AUDIO_BYTES) {
      setAudioError("Recordings must be 50 MB or smaller.");
      return;
    }

    setAudioFile(selected);
    setErrors((current) => ({ ...current, content: undefined }));

    // Use the browser's audio metadata to pre-fill a useful duration in minutes.
    const objectUrl = URL.createObjectURL(selected);
    const audio = new Audio(objectUrl);
    audio.addEventListener(
      "loadedmetadata",
      () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(String(Math.max(1, Math.round(audio.duration / 60))));
        }
        URL.revokeObjectURL(objectUrl);
      },
      { once: true },
    );
    audio.addEventListener("error", () => URL.revokeObjectURL(objectUrl), { once: true });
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
      setPreviewError("Add a transcript to preview. Audio-only imports can be created directly.");
      setPreview(null);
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
    if (!content.trim() && !audioFile) {
      next.content = "Add a transcript, a recording, or both.";
    }
    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || result) return;

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const minutes = buildDurationMinutes();
    const startsAtValue = startsAt.length === 16 ? `${startsAt}:00` : startsAt;
    setImporting(true);
    setSubmitError(null);

    const onSuccess = (
      meeting: Meeting,
      importSummary: ImportSummary | null,
      hadTranscript: boolean,
    ) => {
      setResult({ meeting, importSummary, hadTranscript });
      onImported?.(meeting);
      const audioOnly = Boolean(audioFile) && !content.trim();
      toast.success(
        audioOnly
          ? "Recording uploaded"
          : audioFile
            ? "Recording imported"
            : "Transcript imported",
        audioOnly
          ? `"${meeting.title}" is saved. Transcription is starting in the background.`
          : `"${meeting.title}" is in your library.`,
      );
    };

    const request = audioFile
      ? meetingsApi
          .uploadRecording({
            audio: audioFile,
            title: title.trim(),
            startsAt: startsAtValue,
            durationMinutes: typeof minutes === "number" ? minutes : null,
            participants: parseParticipantLines(participantsText),
            content: content.trim() || undefined,
            format,
          })
          .then((uploaded) =>
            onSuccess(uploaded.meeting, uploaded.importSummary, Boolean(content.trim())),
          )
      : transcriptsApi
          .import({
            title: title.trim(),
            startsAt: startsAtValue,
            durationMinutes: typeof minutes === "number" ? minutes : null,
            participants: parseParticipantLines(participantsText),
            format,
            content,
          })
          .then((imported) => onSuccess(imported.meeting, imported.importSummary, true));

    request
      .catch((error: unknown) => {
        setSubmitError(
          messageOf(
            error,
            audioFile
              ? "The recording could not be imported. Nothing was saved."
              : "The transcript could not be imported.",
          ),
        );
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
    const summary = result.importSummary;
    const title = summary
      ? "Meeting imported"
      : result.hadTranscript
        ? "Recording and transcript imported"
        : "Recording uploaded";
    const description = result.hadTranscript
      ? "The meeting, recording, transcript and participants are saved. AI summaries are optional and can be generated from the meeting page."
      : "The recording is saved and transcription + AI summary are starting automatically. Open the meeting to follow progress.";
    return (
      <Modal
        open
        onClose={close}
        title={title}
        description={description}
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
          {summary ? (
            <dl className="grid grid-cols-2 gap-3 text-[12.5px] sm:grid-cols-4">
              <div className="rounded-md border border-line bg-surface px-3 py-2">
                <dt className="text-ink-faint">Turns</dt>
                <dd className="mt-0.5 text-base font-semibold text-ink">{summary.segmentCount}</dd>
              </div>
              <div className="rounded-md border border-line bg-surface px-3 py-2">
                <dt className="text-ink-faint">Speakers</dt>
                <dd className="mt-0.5 text-base font-semibold text-ink">{summary.speakerCount}</dd>
              </div>
              <div className="rounded-md border border-line bg-surface px-3 py-2">
                <dt className="text-ink-faint">New people</dt>
                <dd className="mt-0.5 text-base font-semibold text-ink">{summary.participantsCreated}</dd>
              </div>
              <div className="rounded-md border border-line bg-surface px-3 py-2">
                <dt className="text-ink-faint">Reused</dt>
                <dd className="mt-0.5 text-base font-semibold text-ink">{summary.participantsReused}</dd>
              </div>
            </dl>
          ) : (
            <div className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5 text-[12.5px] text-ink-dim">
              <FileAudio className="h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
              <span className="min-w-0 flex-1 truncate">
                {result.meeting.audioOriginalName ?? "Recording attached"}
              </span>
              {result.meeting.audioSizeBytes ? (
                <span className="shrink-0 text-ink-faint">
                  {(result.meeting.audioSizeBytes / (1024 * 1024)).toFixed(1)} MB
                </span>
              ) : null}
            </div>
          )}
          {summary && summary.warnings.length > 0 ? (
            <ul className="space-y-1 text-[12.5px] text-warning">
              {summary.warnings.map((warning) => (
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
      title="Import transcript or recording"
      description="Upload a .txt, .vtt or .json transcript, an MP3/WAV recording, or both. Nothing is saved until you import."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={importing}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={handlePreview} loading={previewing} disabled={importing || !content.trim()}>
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

        <div className="rounded-lg border border-dashed border-line-strong bg-surface px-4 py-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-elevated text-accent-ink">
              <FileAudio className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-ink">Recording <span className="font-normal text-ink-faint">(optional)</span></p>
              {audioFile ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-dim">{audioFile.name}</span>
                  <span className="shrink-0 text-[11.5px] text-ink-faint">
                    {(audioFile.size / (1024 * 1024)).toFixed(1)} MB
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAudioFile(null);
                      setAudioError(null);
                    }}
                    disabled={busy}
                    aria-label="Remove recording"
                    className="rounded-md p-1 text-ink-faint transition-colors hover:bg-white/[0.06] hover:text-ink disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              ) : (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-line bg-elevated px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-overlay">
                    <Upload className="h-3.5 w-3.5" aria-hidden />
                    Choose MP3 or WAV
                    <input
                      type="file"
                      accept=".mp3,.wav,audio/mpeg,audio/wav"
                      className="sr-only"
                      disabled={busy}
                      onChange={(event) => {
                        const selected = event.target.files?.[0];
                        event.target.value = "";
                        if (selected) handleAudio(selected);
                      }}
                    />
                  </label>
                  <span className="text-[11.5px] text-ink-faint">Up to 50 MB</span>
                </div>
              )}
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-faint">
                Attach a recording with or without a transcript. Recording-only uploads are
                transcribed and summarized automatically. The duration is filled from the audio
                metadata when possible.
              </p>
            </div>
          </div>
          {audioError ? <p role="alert" className="mt-2 text-[12px] text-danger">{audioError}</p> : null}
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
