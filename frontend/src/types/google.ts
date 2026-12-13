/** Google Drive recording import contracts. */

import type { Meeting } from "@/types/meeting";

export interface GoogleStatus {
  configured: boolean;
  connected: boolean;
  redirectUri: string | null;
  scopes: string[];
  missing: string[];
}

export interface GoogleRecording {
  id: string;
  name: string;
  mimeType: string;
  size: number | null;
  modifiedTime: string | null;
  webViewLink: string | null;
}

export interface GoogleRecordingList {
  recordings: GoogleRecording[];
}

export interface GoogleImportInput {
  fileId: string;
  title?: string;
  startsAt?: string;
  durationMinutes?: number;
  transcript?: string;
}

export interface GoogleImportResult {
  meeting: Meeting;
  transcriptImported: boolean;
}
