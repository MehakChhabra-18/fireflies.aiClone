"use client";

import { useEffect, useState } from "react";

import { participantsApi, isAbortError } from "@/lib/api";
import type { Participant } from "@/types/meeting";

export type ParticipantsStatus = "loading" | "ready" | "error";

export interface ParticipantsState {
  status: ParticipantsStatus;
  participants: Participant[];
}

/** Loads the participant directory once for the filter dropdown. */
export function useParticipants(): ParticipantsState & { refetch: () => void } {
  const [state, setState] = useState<ParticipantsState>({
    status: "loading",
    participants: [],
  });
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    const controller = new AbortController();

    participantsApi
      .list(controller.signal)
      .then((participants) => {
        if (controller.signal.aborted) return;
        setState({ status: "ready", participants });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setState({ status: "error", participants: [] });
      });

    return () => controller.abort();
  }, [reloadKey]);

  return { ...state, refetch };
}

export default useParticipants;
