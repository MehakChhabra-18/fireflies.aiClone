/** Types for global search, the topic filter and file exports. */

export type SearchMatchKind = "title" | "participant" | "transcript" | "summary" | "topic";

export interface SearchMatch {
  kind: SearchMatchKind;
  label: string;
  snippet: string | null;
  startSeconds: number | null;
}

export interface SearchResult {
  meetingId: string;
  title: string;
  startsAt: string;
  durationMinutes: number;
  participants: string[];
  matches: SearchMatch[];
}

export interface SearchResponse {
  query: string;
  total: number;
  items: SearchResult[];
}

export interface TopicCount {
  name: string;
  count: number;
}

export interface TopicDirectoryResponse {
  total: number;
  items: TopicCount[];
}

export type ExportKind = "transcript-txt" | "transcript-vtt" | "summary-md" | "meeting-pdf";
