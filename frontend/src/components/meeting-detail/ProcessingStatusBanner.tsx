"use client";

import {
  AlertCircle,
  CheckCircle2,
  FileAudio,
  Loader2,
  RotateCw,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/common/Button";
import { cn } from "@/lib/cn";
import type { Meeting, ProcessingStage } from "@/types/meeting";

export interface ProcessingStatusBannerProps {
  meeting: Meeting;
  retrying: boolean;
  onRetry: () => void;
}

const ACTIVE_STAGES: ReadonlySet<ProcessingStage> = new Set([
  "uploaded",
  "processing",
  "transcribed",
  "summarizing",
]);

function providerLabel(meeting: Meeting): string {
  const provider = meeting.transcriptionProvider?.trim();
  return provider || "the speech-to-text provider";
}

export function ProcessingStatusBanner({
  meeting,
  retrying,
  onRetry,
}: ProcessingStatusBannerProps) {
  const stage = meeting.processingStage;
  if (!stage) return null;

  const active = ACTIVE_STAGES.has(stage);
  const failed = stage === "failed";
  const completed = stage === "completed";

  let title = "";
  let detail = "";
  if (stage === "uploaded") {
    title = "Recording uploaded";
    detail = "Waiting to start transcription. You can play the recording while it queues.";
  } else if (stage === "processing") {
    title = "Transcription in progress";
    detail = `Converting speech to text with ${providerLabel(meeting)}. The transcript will appear here automatically.`;
  } else if (stage === "transcribed") {
    title = "Transcript ready";
    detail = "Transcript segments are saved. Generating the AI summary, action items and chapters…";
  } else if (stage === "summarizing") {
    title = "Generating AI summary";
    detail = "Reading the transcript and drafting the overview, decisions, action items and chapters.";
  } else if (stage === "completed") {
    title = "Recording processed";
    detail = `Transcript, AI summary, action items and chapters are ready${
      meeting.transcriptionProvider ? ` (${meeting.transcriptionProvider})` : ""
    }.`;
  } else if (stage === "failed") {
    if (meeting.processingErrorStage === "summary") {
      title = "Summary generation failed";
      detail =
        meeting.summaryError ||
        "The transcript is ready, but the AI summary could not be generated.";
    } else {
      title = "Transcription failed";
      detail =
        meeting.transcriptionError ||
        "The recording could not be transcribed. Attach a valid recording and retry.";
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "mb-4 flex flex-wrap items-start gap-3 rounded-xl border px-4 py-3.5",
        failed
          ? "border-danger/35 bg-danger/[0.08]"
          : completed
            ? "border-success/30 bg-success/[0.07]"
            : "border-accent/30 bg-accent-soft/40",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
          failed
            ? "bg-danger/15 text-danger"
            : completed
              ? "bg-success/15 text-success"
              : "bg-accent/15 text-accent-ink",
        )}
        aria-hidden
      >
        {failed ? (
          <AlertCircle className="h-4 w-4" />
        ) : completed ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : active && stage === "processing" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : active && (stage === "transcribed" || stage === "summarizing") ? (
          <Sparkles className="h-4 w-4" />
        ) : (
          <FileAudio className="h-4 w-4" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-[13px] font-medium",
            failed ? "text-danger" : completed ? "text-success" : "text-ink",
          )}
        >
          {title}
        </p>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-dim">{detail}</p>
        {failed && meeting.processingErrorStage === "summary" ? (
          <p className="mt-1 text-[11.5px] text-ink-faint">
            Your transcript is intact. Retrying only regenerates the summary and action items.
          </p>
        ) : null}
      </div>

      {failed && meeting.hasAudio ? (
        <Button
          variant="secondary"
          size="sm"
          loading={retrying}
          icon={<RotateCw className="h-3.5 w-3.5" aria-hidden />}
          onClick={onRetry}
          className="shrink-0"
        >
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export default ProcessingStatusBanner;
