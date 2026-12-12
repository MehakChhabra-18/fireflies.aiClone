"use client";

import { useEffect, useState } from "react";

import { isAbortError, topicsApi } from "@/lib/api";
import type { TopicCount } from "@/types/search";

export type TopicsStatus = "loading" | "ready" | "error";

export interface TopicsState {
  status: TopicsStatus;
  topics: TopicCount[];
}

/** Loads the topic directory for the meetings filter. */
export function useTopics(): TopicsState {
  const [state, setState] = useState<TopicsState>({ status: "loading", topics: [] });

  useEffect(() => {
    const controller = new AbortController();

    topicsApi
      .list(controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setState({ status: "ready", topics: response.items });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setState({ status: "error", topics: [] });
      });

    return () => controller.abort();
  }, []);

  return state;
}

export default useTopics;
