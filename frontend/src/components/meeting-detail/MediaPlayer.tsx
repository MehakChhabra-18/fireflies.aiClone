"use client";

import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Upload,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/common/Button";
import { PLAYBACK_SPEEDS, type PlaybackSpeed, type UseMediaPlayerResult } from "@/hooks/useMediaPlayer";
import { cn } from "@/lib/cn";
import { formatClock } from "@/lib/format";

const SKIP_SECONDS = 10;

export interface MediaPlayerProps {
  player: UseMediaPlayerResult;
  hasAudio: boolean;
  audioName: string | null;
  audioContentType: string | null;
  audioSizeBytes: number | null;
  /** Transcript end, used to warn when it runs past the recording. */
  transcriptDuration: number;
  uploading: boolean;
  uploadError: string | null;
  onUpload: (file: File) => void;
  onRemoveAudio: () => void;
}

const iconButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-dim transition-colors hover:bg-white/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:opacity-40";

function toSpeed(value: string): PlaybackSpeed | null {
  return PLAYBACK_SPEEDS.find((item) => String(item) === value) ?? null;
}

/**
 * Real HTML audio player. With no recording attached the transcript clock runs
 * in a clearly-labelled preview mode instead of pretending audio exists.
 */
export function MediaPlayer({
  player,
  hasAudio,
  audioName,
  audioContentType,
  audioSizeBytes,
  transcriptDuration,
  uploading,
  uploadError,
  onUpload,
  onRemoveAudio,
}: MediaPlayerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const current = formatClock(player.position);
  const total = formatClock(player.duration);
  const ended = player.duration > 0 && !player.isPlaying && player.position >= player.duration - 0.5;
  const overflow = hasAudio && transcriptDuration > player.duration + 1;
  const format = audioContentType === "audio/wav" ? "WAV" : audioContentType === "audio/mpeg" ? "MP3" : null;
  const size =
    audioSizeBytes && audioSizeBytes > 0
      ? audioSizeBytes >= 1024 * 1024
        ? `${(audioSizeBytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(audioSizeBytes / 1024))} KB`
      : null;
  const statusLabel =
    player.audioStatus === "error" ? "Playback error" : player.audioStatus === "loading" ? "Loading" : "Ready";

  return (
    <section aria-label="Media player" className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      {player.audioProps ? <audio {...player.audioProps} className="hidden" /> : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => player.skip(-SKIP_SECONDS)}
            aria-label={`Back ${SKIP_SECONDS} seconds`}
            disabled={!hasAudio || player.duration === 0}
            className={iconButton}
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={player.toggle}
            aria-label={player.isPlaying ? "Pause" : ended ? "Play again" : "Play"}
            disabled={!hasAudio || player.duration === 0}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {player.isPlaying ? (
              <Pause className="h-4.5 w-4.5" aria-hidden />
            ) : (
              <Play className="h-4.5 w-4.5 translate-x-px" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={() => player.skip(SKIP_SECONDS)}
            aria-label={`Forward ${SKIP_SECONDS} seconds`}
            disabled={!hasAudio || player.duration === 0}
            className={iconButton}
          >
            <RotateCw className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-[12px] tabular-nums text-ink-dim">
            <span className="inline-flex items-center gap-1.5">
              {current}
              {player.isSeeking ? (
                <Loader2 className="h-3 w-3 animate-spin text-ink-faint" aria-label="Seeking" />
              ) : null}
            </span>
            <span className="text-ink-faint">{total}</span>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(player.duration, 1)}
            step={0.1}
            value={Math.min(player.position, player.duration)}
            onChange={(event) => player.seek(Number(event.target.value))}
            aria-label="Seek"
            aria-valuetext={`${current} of ${total}`}
            disabled={!hasAudio || player.duration === 0}
            className="mt-2 h-1.5 w-full cursor-pointer accent-accent disabled:cursor-not-allowed"
          />
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <label className="flex items-center gap-2 text-[12px] text-ink-faint">
            Speed
            <select
              value={String(player.speed)}
              onChange={(event) => {
                const next = toSpeed(event.target.value);
                if (next !== null) player.setSpeed(next);
              }}
              disabled={!hasAudio}
              className="h-8 rounded-md border border-line bg-elevated px-2 text-[12.5px] text-ink outline-none transition-colors hover:border-line-strong focus:border-accent/60 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {PLAYBACK_SPEEDS.map((option) => (
                <option key={option} value={String(option)}>
                  {option}x
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={player.toggleMute}
              aria-label={player.muted ? "Unmute" : "Mute"}
              disabled={!hasAudio}
              className={iconButton}
            >
              {player.muted || player.volume === 0 ? (
                <VolumeX className="h-4 w-4" aria-hidden />
              ) : player.volume < 0.5 ? (
                <Volume1 className="h-4 w-4" aria-hidden />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={player.muted ? 0 : player.volume}
              onChange={(event) => player.setVolume(Number(event.target.value))}
              aria-label="Volume"
              disabled={!hasAudio}
              className="h-1.5 w-16 cursor-pointer accent-accent disabled:cursor-not-allowed disabled:opacity-40"
            />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] text-ink-faint">
        {hasAudio ? (
          <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
            Recording attached
            {audioName ? <span className="text-ink-faint">· {audioName}</span> : null}
            {format ? <span className="text-ink-faint">· {format}</span> : null}
            {size ? <span className="text-ink-faint">· {size}</span> : null}
            <span className={cn("text-ink-faint", player.audioStatus === "error" && "text-danger")}>
              · {statusLabel}
            </span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-faint" aria-hidden />
            No recording attached — attach an MP3 or WAV to play audio.
          </span>
        )}

        {player.audioStatus === "loading" ? (
          <span className="inline-flex items-center gap-1.5">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
            Loading recording…
          </span>
        ) : null}
        {ended ? <span className="text-ink-dim">Playback finished</span> : null}
        {overflow ? (
          <span className="text-warning">Transcript runs past the end of the recording</span>
        ) : null}

        <span className="ml-auto flex items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept=".mp3,.wav,audio/mpeg,audio/wav"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onUpload(file);
            }}
          />
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[11.5px]"
            loading={uploading}
            icon={<Upload className="h-3.5 w-3.5" aria-hidden />}
            onClick={() => fileRef.current?.click()}
          >
            {hasAudio ? "Replace recording" : "Attach recording"}
          </Button>
          {hasAudio ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11.5px] text-danger hover:text-danger"
              onClick={() => {
                if (window.confirm("Remove this recording? The transcript and summary are kept.")) {
                  onRemoveAudio();
                }
              }}
            >
              Remove
            </Button>
          ) : null}
        </span>
      </div>

      {player.audioStatus === "error" || uploadError ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12px] leading-relaxed text-danger"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{uploadError ?? player.error}</span>
        </div>
      ) : null}
    </section>
  );
}

export default MediaPlayer;
