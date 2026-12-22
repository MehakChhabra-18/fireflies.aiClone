"use client";

import { Cloud, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { googleApi, googleOAuthUrl } from "@/lib/api";
import type { GoogleRecording, GoogleStatus } from "@/types/google";

export interface GoogleDriveImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (meetingId: string) => void;
}

function formatSize(bytes: number | null): string {
  if (!bytes) return "";
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Google Drive OAuth + recording import, with honest setup guidance when unconfigured. */
export function GoogleDriveImportModal({
  open,
  onClose,
  onImported,
}: GoogleDriveImportModalProps) {
  const toast = useToast();
  const [status, setStatus] = useState<GoogleStatus | null>(null);
  const [recordings, setRecordings] = useState<GoogleRecording[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState("");
  const [title, setTitle] = useState("");
  const [transcript, setTranscript] = useState("");
  const [importing, setImporting] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await googleApi.status();
      setStatus(next);
      if (next.configured && next.connected) {
        const list = await googleApi.recordings();
        setRecordings(list.recordings);
        setSelected((current) => current || list.recordings[0]?.id || "");
      } else {
        setRecordings([]);
        setSelected("");
      }
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not check Google Drive.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [open, refresh]);

  const connect = () => {
    window.open(googleOAuthUrl, "_blank", "noopener,noreferrer");
    toast.info(
      "Google sign-in opened",
      "Authorize Drive, then return here and refresh the status.",
    );
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected || importing) return;
    setImporting(true);
    setError(null);
    try {
      const result = await googleApi.import({
        fileId: selected,
        title: title.trim() || undefined,
        transcript: transcript.trim() || undefined,
      });
      toast.success(
        "Recording imported",
        result.transcriptImported
          ? "Audio and transcript are ready."
          : "Transcription and AI summary are starting automatically.",
      );
      onImported(result.meeting.id);
      onClose();
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "The recording could not be imported.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import from Google Drive"
      description="Connect an authorized Google account and import a Google Meet recording."
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {loading ? (
        <div className="flex items-center gap-2 py-6 text-[13px] text-ink-faint">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Checking Google Drive…
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] leading-relaxed text-danger"
        >
          {error}
        </div>
      ) : !status ? null : !status.configured ? (
        <div className="space-y-3 text-[13px] leading-relaxed text-ink-dim">
          <p>Google Drive is not configured on this backend yet.</p>
          <div className="rounded-lg border border-line bg-surface p-3 text-[12px]">
            <p className="font-medium text-ink">Required environment variables</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {(status.missing.length
                ? status.missing
                : ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]
              ).map((name) => (
                <li key={name}>
                  <code>{name}</code>
                </li>
              ))}
            </ul>
          </div>
          <p>
            Create an OAuth 2.0 Client ID (Web application) in Google Cloud, enable the Google
            Drive API, and add this redirect URI to the client:
          </p>
          <code className="block break-all rounded-md bg-control px-2 py-1.5 text-[11.5px] text-ink">
            {status.redirectUri ?? "http://127.0.0.1:8000/api/google/oauth/callback"}
          </code>
          <p>
            Then set <code>GOOGLE_REDIRECT_URI</code> and <code>FRONTEND_URL</code> in{" "}
            <code>backend/.env</code>, restart the API, and reopen this dialog. The rest of the
            app works without Google Drive.
          </p>
        </div>
      ) : !status.connected ? (
        <div className="space-y-4">
          <p className="text-[13px] leading-relaxed text-ink-dim">
            Connect a Google account to list Meet recordings stored in Drive. Only the read-only
            Drive scope is requested; OAuth tokens stay on the backend.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button icon={<ExternalLink className="h-4 w-4" aria-hidden />} onClick={connect}>
              Connect Google Drive
            </Button>
            <Button
              variant="secondary"
              icon={<RefreshCw className="h-4 w-4" aria-hidden />}
              onClick={() => void refresh()}
            >
              Refresh status
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] text-ink-dim">
              {recordings.length} recording{recordings.length === 1 ? "" : "s"} found in Drive.
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden />}
              onClick={() => void refresh()}
            >
              Refresh
            </Button>
          </div>

          {recordings.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[12.5px] leading-relaxed text-ink-faint">
              No audio or video recordings were found in this Google Drive.
            </p>
          ) : (
            <>
              <label className="block text-[12px] font-medium text-ink-dim">
                Recording
                <select
                  value={selected}
                  onChange={(event) => setSelected(event.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-accent/60"
                >
                  {recordings.map((recording) => (
                    <option key={recording.id} value={recording.id}>
                      {recording.name}
                      {recording.size ? ` · ${formatSize(recording.size)}` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[12px] font-medium text-ink-dim">
                Meeting title (optional)
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Defaults to the Drive file name"
                  className="mt-1 h-9 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none placeholder:text-ink-faint focus:border-accent/60"
                />
              </label>

              <label className="block text-[12px] font-medium text-ink-dim">
                Transcript (optional)
                <textarea
                  value={transcript}
                  onChange={(event) => setTranscript(event.target.value)}
                  rows={5}
                  placeholder="Paste a transcript if you have one…"
                  className="mt-1 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none placeholder:text-ink-faint focus:border-accent/60"
                />
              </label>

              <p className="text-[11.5px] leading-relaxed text-ink-faint">
                Google Meet recordings do not always include a transcript. Leave this blank to
                transcribe the recording automatically with speech-to-text and generate its AI
                summary.
              </p>

              <Button
                type="submit"
                loading={importing}
                disabled={!selected || importing}
                icon={<Cloud className="h-4 w-4" aria-hidden />}
              >
                Import recording
              </Button>
            </>
          )}
        </form>
      )}
    </Modal>
  );
}

export default GoogleDriveImportModal;
