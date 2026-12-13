"use client";

import { UploadCloud } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent } from "react";

import { AskFredSidePanel } from "@/components/assistant/AskFredSidePanel";
import { useToast } from "@/components/common/Toast";
import { ImportTranscriptModal } from "@/components/import/ImportTranscriptModal";
import { meetingsApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatMeetingDate } from "@/lib/format";
import type { Meeting } from "@/types/meeting";

function sizeLabel(bytes: number | null): string {
  if (!bytes) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadsPage() {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [initialAudio, setInitialAudio] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploads, setUploads] = useState<Meeting[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    meetingsApi
      .list({ sort: "newest", limit: 100 }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setUploads(response.items.filter((meeting) => meeting.hasAudio));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [uploadOpen]);

  const acceptFile = (file: File) => {
    const suffix = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (suffix !== "mp3" && suffix !== "wav") {
      toast.error("Unsupported file", "Upload an MP3 or WAV recording.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Recording is too large", "The audio upload limit is 50 MB.");
      return;
    }
    setInitialAudio(file);
    setUploadOpen(true);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) acceptFile(file);
  };

  return (
    <div className="flex h-[calc(100dvh-72px)] w-full">
      <section className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-1 flex-col items-center px-6 py-8">
          <div className="w-full max-w-[900px]">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cn(
                "flex flex-col items-center rounded-xl border border-dashed px-6 py-12 text-center transition-colors",
                dragging
                  ? "border-accent bg-accent-soft/30"
                  : "border-accent/35 bg-accent-soft/15",
              )}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-elevated text-accent-ink">
                <UploadCloud className="h-6 w-6" strokeWidth={1.8} aria-hidden />
              </span>
              <h1 className="mt-6 text-[20px] font-semibold tracking-tight text-ink">
                Upload audio recordings
              </h1>
              <p className="mt-2 max-w-[590px] text-[14px] leading-relaxed text-ink-faint">
                Drag and drop an MP3 or WAV here, up to 50 MB. Transcripts can be imported from the
                Meetings library.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".mp3,.wav,audio/mpeg,audio/wav"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) acceptFile(file);
                  event.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-7 flex h-10 items-center gap-2 rounded-md border border-line bg-elevated px-4 text-[13px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-control"
              >
                Browse Files
              </button>
              <button
                type="button"
                onClick={() =>
                  toast.info("Supported formats", "MP3 and WAV audio recordings up to 50 MB.")
                }
                className="mt-4 text-[12px] text-ink-faint underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink-dim"
              >
                Supported formats
              </button>
            </div>

            {uploads.length > 0 ? (
              <div className="mt-8">
                <h2 className="text-[14px] font-semibold text-ink">My Uploads</h2>
                <ul className="mt-3 space-y-2">
                  {uploads.map((meeting) => (
                    <li key={meeting.id}>
                      <Link
                        href={`/meetings/${meeting.id}`}
                        className="flex items-center gap-3 rounded-xl border border-line bg-elevated px-4 py-3 transition-colors hover:border-line-strong hover:bg-control/40"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#3b82f6] text-[10px] font-bold uppercase text-white">
                          {meeting.audioOriginalName?.split(".").pop() ?? "wav"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-ink">
                            {meeting.audioOriginalName ?? meeting.title}
                          </span>
                          <span className="mt-0.5 block text-[11.5px] text-ink-faint">
                            {formatMeetingDate(meeting.startsAt)} · {meeting.durationMinutes} min
                            {meeting.audioSizeBytes
                              ? ` · ${sizeLabel(meeting.audioSizeBytes)}`
                              : ""}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <AskFredSidePanel
        contextLabel="Uploads"
        subtitle="Get answers from your uploads"
        suggestions={[
          { label: "Summarize my uploaded recordings", emoji: "📄" },
          { label: "Key ideas", emoji: "💡" },
          { label: "Key decisions", emoji: "🧠" },
        ]}
      />

      <ImportTranscriptModal
        open={uploadOpen}
        initialAudio={initialAudio}
        onClose={() => {
          setUploadOpen(false);
          setInitialAudio(null);
        }}
      />
    </div>
  );
}

export default UploadsPage;
