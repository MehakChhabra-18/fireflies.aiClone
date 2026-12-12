"use client";

import { useCallback, useEffect, useState } from "react";

import { meetingsApi } from "@/lib/api";
import type { Meeting } from "@/types/meeting";

export type MeetingsStatus = "loading" | "ready" | "error";

export interface RecentMeetingsState {
  status: MeetingsStatus;
  meetings: Meeting[];
  error: string | null;
}

/**
 * Loads the recent meetings list from the backend
 * (`GET /api/meetings?limit=4&sort=newest`).
 *
 * Phase 2 note: the meetings API is live, so this hook now renders real
 * data. If the backend is down the rejection surfaces as the section's
 * error state with a retry action.
 *
 * The effect only kicks off the request; state updates happen in the
 * promise callbacks (the initial state is already "loading").
 */
export function useRecentMeetings(limit = 4): RecentMeetingsState & { refetch: () => void } {
  const [state, setState] = useState<RecentMeetingsState>({
    status: "loading",
    meetings: [],
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);

  /** Re-runs the request; sets the loading state from the caller's context. */
  const refetch = useCallback(() => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    meetingsApi
      .listRecent(controller.signal)
      .then((meetings) => {
        if (!controller.signal.aborted) {
          setState({ status: "ready", meetings: meetings.slice(0, limit), error: null });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "Unable to reach the server";
        setState({ status: "error", meetings: [], error: message });
      });

    return () => controller.abort();
  }, [limit, reloadKey]);

  return { ...state, refetch };
}
