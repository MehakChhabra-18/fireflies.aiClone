/** Transcript import and AskFred contracts, matching the Phase 4 API responses. */

import type { Meeting } from "@/types/meeting";

export type TranscriptFormat = "auto" | "txt" | "vtt" | "json";

/** Detected format of a parsed transcript (never "auto"). */
export type DetectedFormat = "txt" | "vtt" | "json";

export type TimingMode = "actual" | "estimated" | "mixed";

export interface TranscriptPreviewSegment {
  speaker: string;
  text: string;
  startSeconds: number;
  endSeconds: number;
  estimated: boolean;
  line: number;
}

export interface TranscriptPreview {
  format: DetectedFormat;
  timing: TimingMode;
  title: string | null;
  segmentCount: number;
  speakers: string[];
  durationSeconds: number;
  warnings: string[];
  /** The first few turns only, for display. */
  segments: TranscriptPreviewSegment[];
}

export interface TranscriptPreviewInput {
  format: TranscriptFormat;
  content: string;
  durationMinutes?: number | null;
}

export interface ImportParticipantInput {
  name: string;
  email?: string | null;
}

export interface TranscriptImportInput {
  title: string;
  startsAt: string;
  durationMinutes?: number | null;
  participants: ImportParticipantInput[];
  format: TranscriptFormat;
  content: string;
}

export interface ImportSummary {
  segmentCount: number;
  speakerCount: number;
  timing: TimingMode;
  participantsCreated: number;
  participantsReused: number;
  warnings: string[];
}

export interface TranscriptImportResult {
  meeting: Meeting;
  importSummary: ImportSummary;
}

/** Combined recording + optional transcript upload from the import dialog. */
export interface RecordingUploadInput {
  audio: File;
  title: string;
  startsAt: string;
  durationMinutes?: number | null;
  participants: ImportParticipantInput[];
  content?: string;
  format?: TranscriptFormat;
  /** Default true for audio-only uploads; false keeps the old attach-only behavior. */
  autoTranscribe?: boolean;
}

export interface RecordingUploadResult {
  meeting: Meeting;
  importSummary: ImportSummary | null;
}

export type AskFredScope = "meeting" | "all";

export type AskFredBasis = "explicit" | "inferred" | "not_found";

export interface AskFredReference {
  meetingId: string;
  meetingTitle: string;
  startSeconds: number | null;
  endSeconds: number | null;
  speaker: string | null;
}

export interface AskFredAnswer {
  answer: string;
  basis: AskFredBasis;
  scope: AskFredScope;
  references: AskFredReference[];
  model: string;
}

export interface AskFredTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AskFredRequest {
  question: string;
  /** null asks across all meetings. */
  meetingId: string | null;
  history: AskFredTurn[];
}
