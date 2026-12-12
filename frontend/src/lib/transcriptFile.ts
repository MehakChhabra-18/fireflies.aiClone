/** Client-side checks for transcript files before they are sent to the API. */

import type { TranscriptFormat } from "@/types/transcript";

export const MAX_TRANSCRIPT_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_EXTENSIONS = [".txt", ".vtt", ".json"] as const;
export const ACCEPT_ATTRIBUTE = ACCEPTED_EXTENSIONS.join(",");

const formatByExtension: Record<string, TranscriptFormat> = {
  ".txt": "txt",
  ".vtt": "vtt",
  ".json": "json",
};

export interface LoadedTranscriptFile {
  content: string;
  format: TranscriptFormat;
  name: string;
}

export class TranscriptFileError extends Error {}

/** Validates the extension and size, then reads the text. Throws TranscriptFileError on problems. */
export async function loadTranscriptFile(file: File): Promise<LoadedTranscriptFile> {
  const dot = file.name.lastIndexOf(".");
  const extension = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";
  const format = formatByExtension[extension];
  if (!format) {
    throw new TranscriptFileError(
      `"${file.name}" is not supported. Use a .txt, .vtt or .json transcript.`,
    );
  }
  if (file.size > MAX_TRANSCRIPT_BYTES) {
    throw new TranscriptFileError("That file is larger than 2 MB. Split the transcript and import the parts.");
  }
  if (file.size === 0) {
    throw new TranscriptFileError("That file is empty.");
  }

  const content = await file.text();
  if (!content.trim()) {
    throw new TranscriptFileError("That file has no text in it.");
  }
  return { content, format, name: file.name };
}

/**
 * Parses "Name" or "Name <email>" lines into participant inputs. Email validation happens on
 * the server, which returns a field-level error if it is malformed.
 */
export function parseParticipantLines(text: string): { name: string; email: string | null }[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const match = line.match(/^(.*?)\s*<([^>]*)>\s*$/);
      if (match) {
        const email = match[2].trim() || null;
        const name = match[1].trim() || email?.split("@")[0] || "";
        return { name, email };
      }
      return { name: line, email: null };
    })
    .filter((person) => person.name.length > 0);
}
