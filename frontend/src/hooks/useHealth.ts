"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { healthApi } from "@/lib/api";
import type { HealthResponse } from "@/types/api";

export type HealthStatus = "checking" | "online" | "offline";

export interface HealthState {
  status: HealthStatus;
  data: HealthResponse | null;
}

/**
 * Pings `GET /api/health` on mount so the shell can show whether the
 * FastAPI backend is reachable. State only changes inside the promise
 * callbacks, never synchronously in the effect body.
 */
export function useHealth(): HealthState & { refresh: () => void } {
  const [state, setState] = useState<HealthState>({ status: "checking", data: null });
  const mounted = useRef(true);

  const load = useCallback(() => {
    healthApi
      .get()
      .then((data) => {
        if (mounted.current) setState({ status: "online", data });
      })
      .catch(() => {
        if (mounted.current) setState({ status: "offline", data: null });
      });
  }, []);

  /** Manual re-check (sidebar status button) — resets to "checking" first. */
  const refresh = useCallback(() => {
    setState((current) =>
      current.status === "checking" ? current : { ...current, status: "checking" },
    );
    load();
  }, [load]);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  return { ...state, refresh };
}
