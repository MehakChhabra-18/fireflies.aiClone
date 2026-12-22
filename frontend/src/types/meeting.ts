/** Domain types for meetings, matching the API responses. */

export type MeetingStatus = "processing" | "processed" | "failed";

export type ProcessingStage =
  | "uploaded"
  | "processing"
  | "transcribed"
  | "summarizing"
  | "completed"
  | "failed";

export type SortOption = "newest" | "oldest";

export interface Participant {
  id: string;
  name: string;
  email: string;
  title: string | null;
  /** Per-meeting role, e.g. "host". */
  role: string | null;
}

export interface Meeting {
  id: string;
  ownerId: string;
  title: string;
  description: string | null;
  /** ISO-8601 start timestamp (local wall-clock, no offset). */
  startsAt: string;
  durationMinutes: number;
  status: MeetingStatus;
  participantCount: number;
  participants: Participant[];
  topics: string[];
  /** True when a recording is attached and can be streamed. */
  hasAudio: boolean;
  audioOriginalName: string | null;
  audioContentType: string | null;
  audioSizeBytes: number | null;
  audioUpdatedAt: string | null;
  audioDurationSeconds: number | null;
  // Background transcription → summary pipeline state (null for manual meetings).
  transcriptionStatus: string | null;
  transcriptionProvider: string | null;
  transcriptionLanguage: string | null;
  transcriptionError: string | null;
  summaryStatus: string | null;
  summaryError: string | null;
  processingErrorStage: string | null;
  processingStage: ProcessingStage | null;
  processingAttempts: number;
  processingStartedAt: string | null;
  processingCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingListResponse {
  items: Meeting[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface MeetingListParams {
  search?: string;
  participant?: string;
  topic?: string;
  startDate?: string;
  endDate?: string;
  sort?: SortOption;
  page?: number;
  limit?: number;
}

/** Participant payload accepted by create / update. */
export interface ParticipantInput {
  name: string;
  email: string;
  title?: string | null;
  role?: string | null;
}

export interface MeetingCreateInput {
  title: string;
  description?: string | null;
  startsAt: string;
  durationMinutes: number;
  participants: ParticipantInput[];
  topics?: string[];
}

export type MeetingUpdateInput = Partial<MeetingCreateInput>;

export interface TranscriptSegment {
  id: string;
  sequence: number;
  speakerName: string;
  participantId: string | null;
  startSeconds: number;
  endSeconds: number;
  text: string;
  /** True when this turn's timing was generated (imported text without timestamps). */
  timestampsEstimated: boolean;
}

export interface TranscriptResponse {
  meetingId: string;
  meetingTitle: string;
  total: number;
  segments: TranscriptSegment[];
}

export interface Summary {
  id: string;
  meetingId: string;
  content: string;
  /** Newline-separated "- " bullets; null when the stored summary has none. */
  keyPoints: string | null;
  /** Newline-separated "- " bullets. */
  decisions: string | null;
  /** Newline-separated "- " bullets. */
  nextSteps: string | null;
  /** Gemini model id for AI-generated summaries; null for seeded text. */
  generatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ActionItemStatus = "open" | "in_progress" | "done";

/** A topic as it appears in one meeting; chapters carry timing. */
export interface MeetingTopic {
  id: string;
  name: string;
  description: string | null;
  startSeconds: number | null;
  endSeconds: number | null;
}

export interface TopicListResponse {
  meetingId: string;
  total: number;
  items: MeetingTopic[];
}

export interface ActionItemCreateInput {
  title: string;
  description?: string | null;
  assigneeId?: string | null;
  dueDate?: string | null;
  status?: ActionItemStatus;
}

/** Only the keys present are sent; `null` clears a nullable field. */
export interface ActionItemUpdateInput {
  title?: string;
  description?: string | null;
  assigneeId?: string | null;
  dueDate?: string | null;
  status?: ActionItemStatus;
}

export interface GenerationStats {
  actionItemsAdded: number;
  actionItemsUpdated: number;
  topicsAdded: number;
  chaptersTotal: number;
}

/** Response of POST /api/meetings/{id}/generate-summary. */
export interface MeetingIntelligence {
  meetingId: string;
  summary: Summary;
  actionItems: ActionItem[];
  topics: MeetingTopic[];
  stats: GenerationStats;
  /** Set when Gemini was unavailable and a labelled local fallback was saved. */
  notice?: string | null;
}

export interface ActionItem {
  id: string;
  meetingId: string;
  title: string;
  description: string | null;
  assigneeId: string | null;
  assignee: Participant | null;
  dueDate: string | null;
  status: ActionItemStatus;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface ActionItemListResponse {
  meetingId: string;
  total: number;
  items: ActionItem[];
}
