"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { formatClock } from "@/lib/format";
import type { TranscriptPreview } from "@/types/transcript";

const formatLabel: Record<TranscriptPreview["format"], string> = {
  txt: "Plain text",
  vtt: "WebVTT",
  json: "JSON",
};

export interface TranscriptPreviewPanelProps {
  preview: TranscriptPreview;
}

/** What the importer understood: format, timing source, speakers and the first turns. */
export function TranscriptPreviewPanel({ preview }: TranscriptPreviewPanelProps) {
  const timingTone = preview.timing === "actual" ? "success" : "warning";
  const timingLabel =
    preview.timing === "actual"
      ? "Measured timestamps"
      : preview.timing === "estimated"
        ? "Estimated timestamps"
        : "Mixed timestamps";

  return (
    <div className="space-y-4 rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
        <p className="text-[13px] font-medium text-ink">Preview</p>
        <Badge tone="accent">{formatLabel[preview.format]}</Badge>
        <Badge tone={timingTone}>{timingLabel}</Badge>
        <span className="ml-auto text-[12px] text-ink-faint">
          {preview.segmentCount} turn{preview.segmentCount === 1 ? "" : "s"} · {preview.speakers.length} speaker
          {preview.speakers.length === 1 ? "" : "s"}
        </span>
      </div>

      {preview.warnings.length > 0 ? (
        <ul className="space-y-1.5 rounded-md border border-warning/30 bg-warning/10 px-3 py-2.5" aria-label="Import warnings">
          {preview.warnings.map((warning) => (
            <li key={warning} className="flex gap-2 text-[12.5px] leading-relaxed text-warning">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap gap-1.5" aria-label="Speakers">
        {preview.speakers.map((speaker) => (
          <span key={speaker} className="rounded-full border border-line bg-elevated px-2.5 py-0.5 text-[12px] text-ink-dim">
            {speaker}
          </span>
        ))}
      </div>

      <ol className="max-h-56 space-y-2 overflow-y-auto pr-1">
        {preview.segments.map((segment) => (
          <li key={`${segment.line}-${segment.startSeconds}`} className="rounded-md border border-line bg-elevated/50 px-3 py-2">
            <div className="flex items-baseline gap-2 text-[12px]">
              <span className="font-medium text-ink">{segment.speaker}</span>
              <span className="tabular-nums text-ink-faint">
                {formatClock(segment.startSeconds)}–{formatClock(segment.endSeconds)}
              </span>
              {segment.estimated ? <span className="text-[11px] text-warning">estimated</span> : null}
            </div>
            <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-dim">{segment.text}</p>
          </li>
        ))}
      </ol>
      {preview.segmentCount > preview.segments.length ? (
        <p className="text-[12px] text-ink-faint">
          Showing the first {preview.segments.length} of {preview.segmentCount} turns.
        </p>
      ) : null}
    </div>
  );
}

export default TranscriptPreviewPanel;
