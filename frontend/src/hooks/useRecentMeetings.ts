"use client";

import { useCallback, useEffect, useState } from "react";

import { meetingsApi } from "@/lib/api";
import type { Meeting } from "@/types/meeting";

export type MeetingsStatus = "loading" | "ready" | "error";

export interface RecentMeetingsState {
  status: MeetingsStatus;
  meetings: Meeting[];
  total: number;
  error: string | null;
}

/**
 * Loads the recent meetings list from the backend
 * (`GET /api/meetings?limit=N&sort=newest`).
 *
 * Returns the matching page of meetings plus the library total so dashboard
 * cards can show a real count instead of a hard-coded number.
 */
export function useRecentMeetings(limit = 4): RecentMeetingsState & { refetch: () => void } {
  const [state, setState] = useState<RecentMeetingsState>({
    status: "loading",
    meetings: [],
    total: 0,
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
      .list({ limit: Math.max(1, limit), sort: "newest" }, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) {
          setState({
            status: "ready",
            meetings: response.items.slice(0, limit),
            total: response.total,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "Unable to reach the server";
        setState({ status: "error", meetings: [], total: 0, error: message });
      });

    return () => controller.abort();
  }, [limit, reloadKey]);

  return { ...state, refetch };
}
