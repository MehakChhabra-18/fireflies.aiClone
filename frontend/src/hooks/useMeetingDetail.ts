"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError, isAbortError, meetingsApi } from "@/lib/api";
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
}

export type MeetingDetailState =
  | { status: "loading" }
  | { status: "ready"; data: MeetingDetailData }
  | { status: "error"; message: string; notFound: boolean };

export interface UseMeetingDetailResult {
  state: MeetingDetailState;
  /** True while Gemini generation is in flight. */
  generating: boolean;
  generateError: string | null;
  retry: () => void;
  refresh: () => Promise<void>;
  generate: () => Promise<GenerationStats | null>;
  createActionItem: (input: ActionItemCreateInput) => Promise<ActionItem>;
  updateActionItem: (itemId: string, input: ActionItemUpdateInput) => Promise<ActionItem>;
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
  const [meeting, transcript, summary, actionItems, topics] = await Promise.all([
    meetingsApi.get(meetingId, signal),
    meetingsApi.transcript(meetingId, signal),
    loadSummary(meetingId, signal),
    meetingsApi.actionItems(meetingId, signal),
    meetingsApi.topics(meetingId, signal),
  ]);
  return {
    meeting,
    segments: transcript.segments,
    summary,
    actionItems: actionItems.items,
    topics: topics.items,
  };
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
  const generatingRef = useRef(false);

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

  const generate = useCallback(async (): Promise<GenerationStats | null> => {
    if (generatingRef.current) return null;
    generatingRef.current = true;
    setGenerating(true);
    setGenerateError(null);

    try {
      const result = await meetingsApi.generateSummary(meetingId);
      patchReady((data) => ({
        ...data,
        summary: result.summary,
        actionItems: result.actionItems,
        topics: result.topics,
      }));
      return result.stats;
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

  return {
    state,
    generating,
    generateError,
    retry,
    refresh,
    generate,
    createActionItem,
    updateActionItem,
  };
}

export default useMeetingDetail;
