"use client";

import { FileText, Upload, X } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

import { Button } from "@/components/common/Button";
import { cn } from "@/lib/cn";
import { ACCEPT_ATTRIBUTE } from "@/lib/transcriptFile";

export interface TranscriptDropzoneProps {
  fileName: string | null;
  disabled?: boolean;
  onFile: (file: File) => void;
  onClear: () => void;
}

/** Drag-and-drop target with a browse fallback for choosing a .txt, .vtt or .json file. */
export function TranscriptDropzone({ fileName, disabled = false, onFile, onClear }: TranscriptDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setDragging(true);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };

  if (fileName) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-ink">
          <FileText className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-ink">{fileName}</p>
          <p className="text-[12px] text-ink-faint">Ready to preview or import</p>
        </div>
        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          aria-label="Remove file"
          className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-white/[0.06] hover:text-ink disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-8 text-center transition-colors",
        dragging ? "border-accent bg-accent-soft/40" : "border-line-strong bg-surface",
        disabled && "opacity-60",
      )}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-elevated text-accent-ink">
        <Upload className="h-4 w-4" aria-hidden />
      </span>
      <p className="text-[13px] font-medium text-ink">
        {dragging ? "Drop the transcript to load it" : "Drag a transcript file here"}
      </p>
      <p className="text-[12px] text-ink-faint">.txt, .vtt or .json · up to 2 MB</p>
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled}
        className="mt-1"
        onClick={() => inputRef.current?.click()}
      >
        Browse files
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        className="sr-only"
        aria-label="Choose a transcript file"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}

export default TranscriptDropzone;
