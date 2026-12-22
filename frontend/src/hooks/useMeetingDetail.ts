"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError, annotationsApi, isAbortError, meetingsApi } from "@/lib/api";
import type {
  Annotation,
  AnnotationCreateInput,
  AnnotationUpdateInput,
} from "@/types/annotation";
import type {
  ActionItem,
  ActionItemCreateInput,
  ActionItemUpdateInput,
  GenerationStats,
  Meeting,
  MeetingTopic,
  Summary,
  TranscriptSegment,
} from "@/types/meeting";

export interface MeetingDetailData {
  meeting: Meeting;
  segments: TranscriptSegment[];
  summary: Summary | null;
  actionItems: ActionItem[];
  topics: MeetingTopic[];
  annotations: Annotation[];
}

export type MeetingDetailState =
  | { status: "loading" }
  | { status: "ready"; data: MeetingDetailData }
  | { status: "error"; message: string; notFound: boolean };

export interface GenerationResult {
  stats: GenerationStats;
  notice: string | null;
}

export interface UseMeetingDetailResult {
  state: MeetingDetailState;
  /** True while Gemini generation is in flight. */
  generating: boolean;
  generateError: string | null;
  /** Non-error notice from the last run, e.g. Gemini quota fallback. */
  notice: string | null;
  retry: () => void;
  refresh: () => Promise<void>;
  /** True while a failed pipeline retry request is in flight. */
  retrying: boolean;
  /** Re-queue a failed transcription/summary run. */
  retryTranscription: () => Promise<void>;
  generate: () => Promise<GenerationResult | null>;
  createActionItem: (input: ActionItemCreateInput) => Promise<ActionItem>;
  updateActionItem: (itemId: string, input: ActionItemUpdateInput) => Promise<ActionItem>;
  deleteActionItem: (itemId: string) => Promise<void>;
  createAnnotation: (input: AnnotationCreateInput) => Promise<Annotation>;
  updateAnnotation: (annotationId: string, input: AnnotationUpdateInput) => Promise<Annotation>;
  deleteAnnotation: (annotationId: string) => Promise<void>;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** Summary is optional: a 404 simply means the meeting has none yet. */
function loadSummary(meetingId: string, signal?: AbortSignal): Promise<Summary | null> {
  return meetingsApi.summary(meetingId, signal).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
}

async function loadDetail(meetingId: string, signal?: AbortSignal): Promise<MeetingDetailData> {
  const [meeting, transcript, summary, actionItems, topics, annotations] = await Promise.all([
    meetingsApi.get(meetingId, signal),
    meetingsApi.transcript(meetingId, signal),
    loadSummary(meetingId, signal),
    meetingsApi.actionItems(meetingId, signal),
    meetingsApi.topics(meetingId, signal),
    annotationsApi.list(meetingId, signal),
  ]);
  return {
    meeting,
    segments: transcript.segments,
    summary,
    actionItems: actionItems.items,
    topics: topics.items,
    annotations: annotations.items,
  };
}

function mergeAnnotation(list: Annotation[], next: Annotation): Annotation[] {
  const others = list.filter(
    (annotation) => annotation.id !== next.id && annotation.segmentId !== next.segmentId,
  );
  return [...others, next].sort((a, b) => a.segment.sequence - b.segment.sequence);
}

/**
 * Loads one meeting's detail (metadata, transcript, summary, tasks, chapters)
 * and exposes the mutations the detail page needs. State only changes inside
 * promise callbacks and event handlers, never synchronously inside an effect.
 */
export function useMeetingDetail(meetingId: string): UseMeetingDetailResult {
  const [state, setState] = useState<MeetingDetailState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const generatingRef = useRef(false);
  const retryingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    loadDetail(meetingId, controller.signal)
      .then((data) => {
        setState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setState({
          status: "error",
          message: errorMessage(error, "Could not load this meeting."),
          notFound: error instanceof ApiError && error.status === 404,
        });
      });

    return () => controller.abort();
  }, [meetingId, reloadKey]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setReloadKey((key) => key + 1);
  }, []);

  const patchReady = useCallback((patch: (data: MeetingDetailData) => MeetingDetailData) => {
    setState((current) =>
      current.status === "ready" ? { status: "ready", data: patch(current.data) } : current,
    );
  }, []);

  const refresh = useCallback(async () => {
    const data = await loadDetail(meetingId);
    setState({ status: "ready", data });
  }, [meetingId]);

  // A processing meeting keeps polling until the backend worker reaches
  // processed/failed, so a refresh (or navigation) resumes the same view.
  const processing = state.status === "ready" && state.data.meeting.status === "processing";
  useEffect(() => {
    if (!processing) return;
    const timer = window.setInterval(() => {
      void refresh().catch(() => undefined);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [processing, refresh]);

  const retryTranscription = useCallback(async () => {
    if (retryingRef.current) return;
    retryingRef.current = true;
    setRetrying(true);
    try {
      await meetingsApi.retryTranscription(meetingId);
      await refresh();
    } finally {
      retryingRef.current = false;
      setRetrying(false);
    }
  }, [meetingId, refresh]);

  const generate = useCallback(async (): Promise<GenerationResult | null> => {
    if (generatingRef.current) return null;
    generatingRef.current = true;
    setGenerating(true);
    setGenerateError(null);
    setNotice(null);

    try {
      const result = await meetingsApi.generateSummary(meetingId);
      patchReady((data) => ({
        ...data,
        summary: result.summary,
        actionItems: result.actionItems,
        topics: result.topics,
      }));
      const generationNotice = result.notice ?? null;
      setNotice(generationNotice);
      return { stats: result.stats, notice: generationNotice };
    } catch (error: unknown) {
      setGenerateError(errorMessage(error, "AI generation failed. Please try again."));
      return null;
    } finally {
      generatingRef.current = false;
      setGenerating(false);
    }
  }, [meetingId, patchReady]);

  const createActionItem = useCallback(
    async (input: ActionItemCreateInput): Promise<ActionItem> => {
      const created = await meetingsApi.createActionItem(meetingId, input);
      patchReady((data) => ({ ...data, actionItems: [...data.actionItems, created] }));
      return created;
    },
    [meetingId, patchReady],
  );

  const updateActionItem = useCallback(
    async (itemId: string, input: ActionItemUpdateInput): Promise<ActionItem> => {
      const updated = await meetingsApi.updateActionItem(itemId, input);
      patchReady((data) => ({
        ...data,
        actionItems: data.actionItems.map((item) => (item.id === itemId ? updated : item)),
      }));
      return updated;
    },
    [patchReady],
  );

  const deleteActionItem = useCallback(
    async (itemId: string): Promise<void> => {
      await meetingsApi.deleteActionItem(itemId);
      patchReady((data) => ({
        ...data,
        actionItems: data.actionItems.filter((item) => item.id !== itemId),
      }));
    },
    [patchReady],
  );

  const createAnnotation = useCallback(
    async (input: AnnotationCreateInput): Promise<Annotation> => {
      const created = await annotationsApi.create(meetingId, input);
      patchReady((data) => ({
        ...data,
        annotations: mergeAnnotation(data.annotations, created),
      }));
      return created;
    },
    [meetingId, patchReady],
  );

  const updateAnnotation = useCallback(
    async (annotationId: string, input: AnnotationUpdateInput): Promise<Annotation> => {
      const updated = await annotationsApi.update(annotationId, input);
      patchReady((data) => ({
        ...data,
        annotations: mergeAnnotation(data.annotations, updated),
      }));
      return updated;
    },
    [patchReady],
  );

  const deleteAnnotation = useCallback(
    async (annotationId: string): Promise<void> => {
      await annotationsApi.remove(annotationId);
      patchReady((data) => ({
        ...data,
        annotations: data.annotations.filter((annotation) => annotation.id !== annotationId),
      }));
    },
    [patchReady],
  );

  return {
    state,
    generating,
    generateError,
    notice,
    retry,
    refresh,
    retrying,
    retryTranscription,
    generate,
    createActionItem,
    updateActionItem,
    deleteActionItem,
    createAnnotation,
    updateAnnotation,
    deleteAnnotation,
  };
}

export default useMeetingDetail;
