/**
 * Backend access layer.
 *
 * `API_BASE_URL` can be overridden with `NEXT_PUBLIC_API_URL` in
 * `.env.local` when the FastAPI server runs somewhere other than the
 * local default (`http://127.0.0.1:8000`).
 */

import type { HealthResponse } from "@/types/api";
import type {
  Note,
  NoteCreateInput,
  NoteListParams,
  NoteListResponse,
  NoteTagCount,
  NoteTagListResponse,
  NoteUpdateInput,
} from "@/types/note";
import type {
  Annotation,
  AnnotationCreateInput,
  AnnotationListResponse,
  AnnotationUpdateInput,
} from "@/types/annotation";
import type {
  ExportKind,
  SearchResponse,
  TopicDirectoryResponse,
} from "@/types/search";
import type {
  AskFredAnswer,
  AskFredRequest,
  RecordingUploadInput,
  RecordingUploadResult,
  TranscriptImportInput,
  TranscriptImportResult,
  TranscriptPreview,
  TranscriptPreviewInput,
} from "@/types/transcript";
import type {
  ActionItem,
  ActionItemCreateInput,
  ActionItemListResponse,
  ActionItemUpdateInput,
  Meeting,
  MeetingCreateInput,
  MeetingIntelligence,
  MeetingListParams,
  MeetingListResponse,
  MeetingUpdateInput,
  Participant,
  Summary,
  TopicListResponse,
  TranscriptResponse,
} from "@/types/meeting";
import type { SiteAssistantAnswer, SiteAssistantRequest } from "@/types/siteAssistant";
import type {
  GoogleImportInput,
  GoogleImportResult,
  GoogleRecordingList,
  GoogleStatus,
} from "@/types/google";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

/** Absolute URL for resources served by the backend (audio, downloads). */
export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** True when a request was cancelled by the caller (navigation, re-query). */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

/** Pull a human-readable message out of a FastAPI error envelope. */
async function readErrorDetail(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string") return body.detail;

    if (Array.isArray(body.detail)) {
      const first = body.detail[0] as { loc?: unknown; msg?: unknown } | undefined;
      if (first && typeof first.msg === "string") {
        const field = Array.isArray(first.loc)
          ? first.loc.slice(1).join(".")
          : "";
        return field ? `${field}: ${first.msg}` : first.msg;
      }
    }
  } catch {
    // Body was empty or not JSON; fall through to the status line.
  }
  return null;
}

/** Build `/path?a=1&b=2`, skipping empty values. */
function withQuery(
  path: string,
  params: Record<string, string | number | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

/** Perform a JSON request against the FastAPI backend. */
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error: unknown) {
    if (isAbortError(error)) throw error;
    throw new ApiError(
      "Could not reach the API. Check that the backend is running, then try again.",
      0,
    );
  }

  if (!response.ok) {
    const detail = await readErrorDetail(response);
    throw new ApiError(detail ?? `${response.status} ${response.statusText}`, response.status);
  }

  // 204 No Content has no body to parse.
  if (response.status === 204) return undefined as T;

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Multipart upload that reuses the same error envelope handling. */
async function uploadFile<T>(path: string, file: File): Promise<T> {
  const form = new FormData();
  form.append("file", file);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: form,
    });
  } catch {
    throw new ApiError(
      "Could not reach the API. Check that the backend is running, then try again.",
      0,
    );
  }

  if (!response.ok) {
    const detail = await readErrorDetail(response);
    throw new ApiError(detail ?? `${response.status} ${response.statusText}`, response.status);
  }
  return (await response.json()) as T;
}

export const healthApi = {
  /** `GET /api/health` — used by the sidebar status indicator. */
  get: () => request<HealthResponse>("/api/health"),
};

export const meetingsApi = {
  /** `GET /api/meetings` — search, filters, sort and pagination. */
  list: (params: MeetingListParams = {}, signal?: AbortSignal): Promise<MeetingListResponse> =>
    request<MeetingListResponse>(
      withQuery("/api/meetings", {
        search: params.search,
        participant: params.participant,
        topic: params.topic,
        start_date: params.startDate,
        end_date: params.endDate,
        sort: params.sort,
        page: params.page,
        limit: params.limit,
      }),
      { signal },
    ),

  /** The four newest meetings, used by the Home screen. */
  listRecent: async (signal?: AbortSignal): Promise<Meeting[]> => {
    const response = await meetingsApi.list({ limit: 4, sort: "newest" }, signal);
    return response.items;
  },

  /** `GET /api/meetings/{id}` */
  get: (meetingId: string, signal?: AbortSignal): Promise<Meeting> =>
    request<Meeting>(`/api/meetings/${meetingId}`, { signal }),

  /** `POST /api/meetings` */
  create: (input: MeetingCreateInput): Promise<Meeting> =>
    request<Meeting>("/api/meetings", { method: "POST", body: input }),

  /** `PATCH /api/meetings/{id}` */
  update: (meetingId: string, input: MeetingUpdateInput): Promise<Meeting> =>
    request<Meeting>(`/api/meetings/${meetingId}`, { method: "PATCH", body: input }),

  /** `DELETE /api/meetings/{id}` — resolves once the row is gone. */
  remove: (meetingId: string): Promise<void> =>
    request<void>(`/api/meetings/${meetingId}`, { method: "DELETE" }),

  /** `GET /api/meetings/{id}/summary` */
  summary: (meetingId: string, signal?: AbortSignal): Promise<Summary> =>
    request<Summary>(`/api/meetings/${meetingId}/summary`, { signal }),

  /** `GET /api/meetings/{id}/transcript` */
  transcript: (meetingId: string, signal?: AbortSignal): Promise<TranscriptResponse> =>
    request<TranscriptResponse>(`/api/meetings/${meetingId}/transcript`, { signal }),

  /** `GET /api/meetings/{id}/action-items` */
  actionItems: (meetingId: string, signal?: AbortSignal): Promise<ActionItemListResponse> =>
    request<ActionItemListResponse>(`/api/meetings/${meetingId}/action-items`, { signal }),

  /** `POST /api/meetings/{id}/action-items` */
  createActionItem: (meetingId: string, input: ActionItemCreateInput): Promise<ActionItem> =>
    request<ActionItem>(`/api/meetings/${meetingId}/action-items`, {
      method: "POST",
      body: input,
    }),

  /** `PATCH /api/action-items/{id}` — edit fields or change status. */
  updateActionItem: (itemId: string, input: ActionItemUpdateInput): Promise<ActionItem> =>
    request<ActionItem>(`/api/action-items/${itemId}`, { method: "PATCH", body: input }),

  /** `DELETE /api/action-items/{id}` — remove an action item from its meeting. */
  deleteActionItem: (itemId: string): Promise<void> =>
    request<void>(`/api/action-items/${itemId}`, { method: "DELETE" }),

  /** `GET /api/meetings/{id}/topics` — chapters first, then plain topics. */
  topics: (meetingId: string, signal?: AbortSignal): Promise<TopicListResponse> =>
    request<TopicListResponse>(`/api/meetings/${meetingId}/topics`, { signal }),

  /** `POST /api/meetings/{id}/generate-summary` — runs Gemini server-side. */
  generateSummary: (meetingId: string): Promise<MeetingIntelligence> =>
    request<MeetingIntelligence>(`/api/meetings/${meetingId}/generate-summary`, {
      method: "POST",
    }),

  /** `POST /api/meetings/upload` — recording plus optional transcript, one request. */
  uploadRecording: async (input: RecordingUploadInput): Promise<RecordingUploadResult> => {
    const form = new FormData();
    form.append("file", input.audio);
    form.append("title", input.title);
    form.append("starts_at", input.startsAt);
    if (input.durationMinutes) form.append("duration_minutes", String(input.durationMinutes));
    form.append("participants", JSON.stringify(input.participants));
    if (input.content?.trim()) {
      form.append("content", input.content);
      form.append("format", input.format ?? "auto");
    }
    if (input.autoTranscribe === false) form.append("auto_transcribe", "false");

    const response = await fetch(`${API_BASE_URL}/api/meetings/upload`, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: form,
    });
    if (!response.ok) {
      const detail = await readErrorDetail(response);
      throw new ApiError(detail ?? `${response.status} ${response.statusText}`, response.status);
    }
    return (await response.json()) as RecordingUploadResult;
  },

  /** Inline stream URL for the attached recording (supports range requests). */
  audioUrl: (meetingId: string): string => apiUrl(`/api/meetings/${meetingId}/audio`),

  /** `POST /api/meetings/{id}/audio` — attach or replace an MP3/WAV recording. */
  uploadAudio: (meetingId: string, file: File, autoTranscribe = true): Promise<Meeting> =>
    uploadFile<Meeting>(
      `/api/meetings/${meetingId}/audio${autoTranscribe ? "" : "?auto_transcribe=false"}`,
      file,
    ),

  /** `DELETE /api/meetings/{id}/audio` */
  removeAudio: (meetingId: string): Promise<void> =>
    request<void>(`/api/meetings/${meetingId}/audio`, { method: "DELETE" }),

  /** `POST /api/meetings/{id}/transcription/retry` — re-queue a failed run. */
  retryTranscription: (meetingId: string): Promise<Meeting> =>
    request<Meeting>(`/api/meetings/${meetingId}/transcription/retry`, { method: "POST" }),
};

export const annotationsApi = {
  /** `GET /api/meetings/{id}/annotations` — highlights and comments in transcript order. */
  list: (meetingId: string, signal?: AbortSignal): Promise<AnnotationListResponse> =>
    request<AnnotationListResponse>(`/api/meetings/${meetingId}/annotations`, { signal }),

  /** `POST /api/meetings/{id}/annotations` — creates or updates the segment annotation. */
  create: (meetingId: string, input: AnnotationCreateInput): Promise<Annotation> =>
    request<Annotation>(`/api/meetings/${meetingId}/annotations`, {
      method: "POST",
      body: input,
    }),

  /** `PATCH /api/annotations/{id}` — edit the comment or toggle the highlight. */
  update: (annotationId: string, input: AnnotationUpdateInput): Promise<Annotation> =>
    request<Annotation>(`/api/annotations/${annotationId}`, {
      method: "PATCH",
      body: input,
    }),

  /** `DELETE /api/annotations/{id}` */
  remove: (annotationId: string): Promise<void> =>
    request<void>(`/api/annotations/${annotationId}`, { method: "DELETE" }),
};

export const transcriptsApi = {  /** `POST /api/meetings/import/preview` — parse without saving. */
  preview: (input: TranscriptPreviewInput, signal?: AbortSignal): Promise<TranscriptPreview> =>
    request<TranscriptPreview>("/api/meetings/import/preview", {
      method: "POST",
      body: input,
      signal,
    }),

  /** `POST /api/meetings/import` — create a meeting from the transcript (all or nothing). */
  import: (input: TranscriptImportInput): Promise<TranscriptImportResult> =>
    request<TranscriptImportResult>("/api/meetings/import", { method: "POST", body: input }),
};

export const askfredApi = {
  /** `POST /api/askfred` — answer a question from one meeting or from all of them. */
  ask: (input: AskFredRequest, signal?: AbortSignal): Promise<AskFredAnswer> =>
    request<AskFredAnswer>("/api/askfred", { method: "POST", body: input, signal }),
};

export const siteAssistantApi = {
  /** `POST /api/site-assistant` — public Q&A about the site and its features. */
  ask: (input: SiteAssistantRequest, signal?: AbortSignal): Promise<SiteAssistantAnswer> =>
    request<SiteAssistantAnswer>("/api/site-assistant", { method: "POST", body: input, signal }),
};

export const googleApi = {
  /** `GET /api/google/status` — configured/connected state, never tokens. */
  status: (signal?: AbortSignal): Promise<GoogleStatus> =>
    request<GoogleStatus>("/api/google/status", { signal }),

  /** `GET /api/google/drive/recordings` — audio/video files in the user's Drive. */
  recordings: (signal?: AbortSignal): Promise<GoogleRecordingList> =>
    request<GoogleRecordingList>("/api/google/drive/recordings", { signal }),

  /** `POST /api/google/drive/import` — download one recording and create a meeting. */
  import: (input: GoogleImportInput): Promise<GoogleImportResult> =>
    request<GoogleImportResult>("/api/google/drive/import", { method: "POST", body: input }),

  disconnect: (): Promise<{ connected: boolean }> =>
    request<{ connected: boolean }>("/api/google/disconnect", { method: "POST" }),
};

/** Backend OAuth start URL; open it in a popup/tab after a user click. */
export const googleOAuthUrl = `${API_BASE_URL}/api/google/oauth/start`;

export const participantsApi = {
  /** `GET /api/participants` — powers the participant filter. */
  list: (signal?: AbortSignal): Promise<Participant[]> =>
    request<Participant[]>("/api/participants", { signal }),
};

export const notesApi = {
  /** `GET /api/notes` — search, category/pinned/tag filters and sorting. */
  list: (params: NoteListParams = {}, signal?: AbortSignal): Promise<NoteListResponse> =>
    request<NoteListResponse>(
      withQuery("/api/notes", {
        q: params.q,
        category: params.category,
        pinned: params.pinned === undefined ? undefined : String(params.pinned),
        tag: params.tag,
        meeting_id: params.meetingId,
        sort: params.sort,
        page: params.page,
        limit: params.limit,
      }),
      { signal },
    ),

  /** `GET /api/notes/{id}` */
  get: (noteId: string, signal?: AbortSignal): Promise<Note> =>
    request<Note>(`/api/notes/${noteId}`, { signal }),

  /** `POST /api/notes` */
  create: (input: NoteCreateInput): Promise<Note> =>
    request<Note>("/api/notes", { method: "POST", body: input }),

  /** `PATCH /api/notes/{id}` */
  update: (noteId: string, input: NoteUpdateInput): Promise<Note> =>
    request<Note>(`/api/notes/${noteId}`, { method: "PATCH", body: input }),

  /** `DELETE /api/notes/{id}` */
  remove: (noteId: string): Promise<void> =>
    request<void>(`/api/notes/${noteId}`, { method: "DELETE" }),
};

export const noteTagsApi = {
  /** `GET /api/tags` — available tags with note counts. */
  list: (signal?: AbortSignal): Promise<NoteTagListResponse> =>
    request<NoteTagListResponse>("/api/tags", { signal }),

  /** `POST /api/tags` */
  create: (name: string): Promise<NoteTagCount> =>
    request<NoteTagCount>("/api/tags", { method: "POST", body: { name } }),

  /** `DELETE /api/tags/{id}` */
  remove: (tagId: string): Promise<void> =>
    request<void>(`/api/tags/${tagId}`, { method: "DELETE" }),
};

export const searchApi = {
  /** `GET /api/search?q=` — SQL search across titles, people, text, summaries and topics. */
  search: (query: string, signal?: AbortSignal): Promise<SearchResponse> =>
    request<SearchResponse>(withQuery("/api/search", { q: query, limit: 30 }), { signal }),
};

export const topicsApi = {
  /** `GET /api/topics` — the topic directory used by the library filter. */
  list: (signal?: AbortSignal): Promise<TopicDirectoryResponse> =>
    request<TopicDirectoryResponse>("/api/topics", { signal }),
};

export const exportsApi = {
  /** Download URL for a transcript or summary export. */
  url: (meetingId: string, kind: ExportKind): string => {
    if (kind === "meeting-pdf") {
      return apiUrl(`/api/meetings/${meetingId}/export/pdf`);
    }
    if (kind === "summary-md") {
      return apiUrl(`/api/meetings/${meetingId}/export/summary?format=md`);
    }
    const format = kind === "transcript-vtt" ? "vtt" : "txt";
    return apiUrl(`/api/meetings/${meetingId}/export/transcript?format=${format}`);
  },

  /** Start a browser download without navigating away from the page. */
  download: (meetingId: string, kind: ExportKind): void => {
    const link = document.createElement("a");
    link.href = exportsApi.url(meetingId, kind);
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
};
