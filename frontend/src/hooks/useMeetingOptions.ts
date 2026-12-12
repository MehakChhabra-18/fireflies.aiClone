"use client";

import { useEffect, useState } from "react";

import { isAbortError, meetingsApi } from "@/lib/api";

export interface MeetingOption {
  id: string;
  title: string;
  startsAt: string;
}

export type MeetingOptionsState =
  | { status: "loading" }
  | { status: "ready"; options: MeetingOption[] }
  | { status: "error"; message: string };

/** The meetings a user can scope a question to (newest first, up to the API page limit). */
export function useMeetingOptions(): MeetingOptionsState {
  const [state, setState] = useState<MeetingOptionsState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    meetingsApi
      .list({ limit: 100, sort: "newest" }, controller.signal)
      .then((response) => {
        setState({
          status: "ready",
          options: response.items.map((meeting) => ({
            id: meeting.id,
            title: meeting.title,
            startsAt: meeting.startsAt,
          })),
        });
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "Could not load your meetings.",
        });
      });

    return () => controller.abort();
  }, []);

  return state;
}

export default useMeetingOptions;
