"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** Playback speeds offered by the player UI. */
export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

const TICK_MS = 250;

export type AudioStatus = "none" | "loading" | "ready" | "error";

export interface AudioElementProps {
  ref: RefObject<HTMLAudioElement | null>;
  src: string;
  preload: "metadata";
  onLoadedMetadata: () => void;
  onTimeUpdate: () => void;
  onPlay: () => void;
  onPause: () => void;
  onEnded: () => void;
  onError: () => void;
  onWaiting: () => void;
  onCanPlay: () => void;
  onSeeking: () => void;
  onSeeked: () => void;
}

export interface UseMediaPlayerResult {
  /** Current playhead in seconds (fractional). */
  position: number;
  /** Real audio length when a recording is attached, else the transcript length. */
  duration: number;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  /** "none" when the meeting has no recording; the transcript clock is then simulated. */
  audioStatus: AudioStatus;
  error: string | null;
  isSeeking: boolean;
  volume: number;
  muted: boolean;
  toggle: () => void;
  seek: (seconds: number) => void;
  skip: (deltaSeconds: number) => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  /** Spread onto a hidden <audio> element; null when there is no recording. */
  audioProps: AudioElementProps | null;
}

function audioErrorMessage(error: MediaError | null): string {
  switch (error?.code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return "Playback was interrupted. Try again.";
    case MediaError.MEDIA_ERR_NETWORK:
      return "The recording could not be streamed. Check the backend and try again.";
    case MediaError.MEDIA_ERR_DECODE:
      return "The recording could not be decoded. It may be corrupt.";
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return "This browser cannot play the recording (MP3 or WAV is supported).";
    default:
      return "The recording could not be played.";
  }
}

/**
 * Playback state for the meeting media player.
 *
 * With a recording URL the position comes from real `<audio>` events; without
 * one it falls back to a timer so the transcript and chapters remain navigable.
 * Time updates are throttled to 0.1s to avoid re-rendering on every frame.
 */
export function useMediaPlayer(
  fallbackDuration: number,
  initialPosition = 0,
  audioUrl: string | null = null,
): UseMediaPlayerResult {
  const start = Math.min(Math.max(initialPosition, 0), Math.max(fallbackDuration, 0));
  const [position, setPosition] = useState(start);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeedState] = useState<PlaybackSpeed>(1);
  const [volume, setVolumeState] = useState(1);
  const [muted, setMuted] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [status, setStatus] = useState<AudioStatus>(audioUrl ? "loading" : "none");
  const [error, setError] = useState<string | null>(null);

  const positionRef = useRef(start);
  const lastReportedRef = useRef(start);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const duration = audioDuration !== null ? audioDuration : Math.max(fallbackDuration, 0);

  const reportPosition = useCallback((next: number) => {
    positionRef.current = next;
    // timeupdate fires ~4x/second; ignore sub-0.1s changes to limit renders.
    if (Math.abs(next - lastReportedRef.current) < 0.1) return;
    lastReportedRef.current = next;
    setPosition(next);
  }, []);

  // Timer fallback only when no recording is attached.
  useEffect(() => {
    if (audioUrl || !isPlaying) return;

    const timer = window.setInterval(() => {
      const next = Math.min(positionRef.current + (TICK_MS / 1000) * speed, duration);
      if (Math.abs(next - positionRef.current) >= 0.05) {
        positionRef.current = next;
        lastReportedRef.current = next;
        setPosition(next);
      }
      if (next >= duration) setIsPlaying(false);
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [audioUrl, isPlaying, speed, duration]);

  // Keep the element in sync with the controls.
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volume;
    audioRef.current.muted = muted;
  }, [volume, muted]);

  const seek = useCallback(
    (seconds: number) => {
      const clamped = Math.min(Math.max(seconds, 0), duration);
      reportPosition(clamped);
      setPosition(clamped);
      lastReportedRef.current = clamped;
      if (audioRef.current) {
        try {
          audioRef.current.currentTime = clamped;
        } catch {
          // The element may not have metadata yet; onLoadedMetadata re-applies it.
        }
      }
    },
    [duration, reportPosition],
  );

  const toggle = useCallback(() => {
    if (!audioUrl || !audioRef.current) {
      if (!isPlaying && positionRef.current >= duration) {
        positionRef.current = 0;
        lastReportedRef.current = 0;
        setPosition(0);
      }
      setIsPlaying((playing) => !playing);
      return;
    }

    const audio = audioRef.current;
    if (audio.paused) {
      if (audio.ended || positionRef.current >= duration) {
        audio.currentTime = 0;
        reportPosition(0);
        setPosition(0);
      }
      setError(null);
      void audio.play().catch(() => {
        setStatus("error");
        setError(audioErrorMessage(audio.error));
      });
    } else {
      audio.pause();
    }
  }, [audioUrl, duration, isPlaying, reportPosition]);

  const skip = useCallback(
    (deltaSeconds: number) => seek(positionRef.current + deltaSeconds),
    [seek],
  );

  const setSpeed = useCallback((next: PlaybackSpeed) => setSpeedState(next), []);
  const setVolume = useCallback((next: number) => {
    const clamped = Math.min(Math.max(next, 0), 1);
    setVolumeState(clamped);
    if (clamped > 0) setMuted(false);
  }, []);
  const toggleMute = useCallback(() => setMuted((value) => !value), []);

  const onLoadedMetadata = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const real = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null;
    setAudioDuration(real);
    setStatus("ready");
    setError(null);
    audio.playbackRate = speed;
    audio.volume = volume;
    audio.muted = muted;
    const target = Math.min(Math.max(initialPosition, 0), real ?? Math.max(fallbackDuration, 0));
    if (target > 0) {
      try {
        audio.currentTime = target;
      } catch {
        // Ignore: the browser will start at 0.
      }
    }
    reportPosition(target);
    setPosition(target);
    lastReportedRef.current = target;
  }, [fallbackDuration, initialPosition, muted, reportPosition, speed, volume]);

  const onTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    reportPosition(audio.currentTime);
  }, [reportPosition]);

  const onError = useCallback(() => {
    const audio = audioRef.current;
    setStatus("error");
    setIsPlaying(false);
    setError(audioErrorMessage(audio?.error ?? null));
  }, []);

  const audioProps: AudioElementProps | null = audioUrl
    ? {
        ref: audioRef,
        src: audioUrl,
        preload: "metadata",
        onLoadedMetadata,
        onTimeUpdate,
        onPlay: () => setIsPlaying(true),
        onPause: () => setIsPlaying(false),
        onEnded: () => {
          setIsPlaying(false);
          reportPosition(duration);
        },
        onError,
        onWaiting: () => setIsSeeking(true),
        onCanPlay: () => setIsSeeking(false),
        onSeeking: () => setIsSeeking(true),
        onSeeked: () => setIsSeeking(false),
      }
    : null;

  const effectiveStatus: AudioStatus = audioUrl && status === "none" ? "loading" : status;

  return {
    position,
    duration,
    isPlaying,
    speed,
    audioStatus: effectiveStatus,
    error,
    isSeeking,
    volume,
    muted,
    toggle,
    seek,
    skip,
    setSpeed,
    setVolume,
    toggleMute,
    audioProps,
  };
}

export default useMediaPlayer;
