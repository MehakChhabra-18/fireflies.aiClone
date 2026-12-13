/** Notebook note, tag and meeting-link contracts. */

export type NoteCategory = "personal" | "meeting";
export type NoteSource = "manual" | "meeting" | "transcript" | "summary";
export type NoteSort = "updated" | "created" | "title";

export interface NoteTag {
  id: string;
  name: string;
}

export interface NoteMeeting {
  id: string;
  title: string;
  startsAt: string;
}

export interface Note {
  id: string;
  userId: string;
  meetingId: string | null;
  title: string;
  /** Sanitized rich-text HTML from the backend. */
  content: string;
  category: NoteCategory;
  isPinned: boolean;
  source: NoteSource;
  sourceSegmentId: string | null;
  sourceStartSeconds: number | null;
  meeting: NoteMeeting | null;
  tags: NoteTag[];
  createdAt: string;
  updatedAt: string;
}

export interface NoteListResponse {
  items: Note[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface NoteListParams {
  q?: string;
  category?: NoteCategory;
  pinned?: boolean;
  tag?: string;
  meetingId?: string;
  sort?: NoteSort;
  page?: number;
  limit?: number;
}

export interface NoteCreateInput {
  title: string;
  content?: string;
  meetingId?: string | null;
  isPinned?: boolean;
  tags?: string[];
  source?: NoteSource;
  sourceSegmentId?: string | null;
  sourceStartSeconds?: number | null;
}

export interface NoteUpdateInput {
  title?: string;
  content?: string;
  meetingId?: string | null;
  isPinned?: boolean;
  tags?: string[];
  source?: NoteSource;
  sourceSegmentId?: string | null;
  sourceStartSeconds?: number | null;
}

export interface NoteTagCount {
  id: string;
  name: string;
  noteCount: number;
}

export interface NoteTagListResponse {
  items: NoteTagCount[];
  total: number;
}

/** Prefilled data used by the meeting detail integrations. */
export interface NoteDraft {
  meetingId?: string | null;
  meeting?: NoteMeeting | null;
  title?: string;
  content?: string;
  source?: NoteSource;
  sourceSegmentId?: string | null;
  sourceStartSeconds?: number | null;
  tags?: string[];
}
