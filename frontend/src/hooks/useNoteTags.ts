"use client";

import { useEffect, useState } from "react";

import { isAbortError, noteTagsApi } from "@/lib/api";
import type { NoteTagCount } from "@/types/note";

export type NoteTagsStatus = "loading" | "ready" | "error";

export interface UseNoteTagsResult {
  status: NoteTagsStatus;
  tags: NoteTagCount[];
  refetch: () => void;
}

/** Available note tags, refreshed after a note saves or a tag is deleted. */
export function useNoteTags(): UseNoteTagsResult {
  const [status, setStatus] = useState<NoteTagsStatus>("loading");
  const [tags, setTags] = useState<NoteTagCount[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    const controller = new AbortController();
    noteTagsApi
      .list(controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setTags(response.items);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setStatus("error");
      });
    return () => controller.abort();
  }, [reloadKey]);

  return { status, tags, refetch };
}

export default useNoteTags;
