"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { isAbortError, notesApi } from "@/lib/api";
import type { Note, NoteCategory, NoteListParams, NoteSort } from "@/types/note";

export const NOTES_PAGE_SIZE = 9;

export type NoteFilter = "all" | NoteCategory | "pinned";

export interface NoteFilters {
  search: string;
  filter: NoteFilter;
  tag: string;
  meetingId: string;
  sort: NoteSort;
}

export const EMPTY_NOTE_FILTERS: NoteFilters = {
  search: "",
  filter: "all",
  tag: "",
  meetingId: "",
  sort: "updated",
};

export type NotesStatus = "loading" | "ready" | "error";

export interface UseNotesResult {
  status: NotesStatus;
  notes: Note[];
  total: number;
  hasMore: boolean;
  loadingMore: boolean;
  isFetching: boolean;
  error: string | null;
  filters: NoteFilters;
  activeFilterCount: number;
  setSearch: (value: string) => void;
  setFilter: (value: NoteFilter) => void;
  setTag: (value: string) => void;
  setSort: (value: NoteSort) => void;
  clearFilters: () => void;
  loadMore: () => void;
  refetch: () => void;
  refresh: () => void;
}

function messageFor(error: unknown): string {
  return error instanceof Error ? error.message : "Unable to reach the server";
}

/** Server-side notes query with debounced search, filters, tags and sorting. */
export function useNotes(initialMeetingId = ""): UseNotesResult {
  const [filters, setFilters] = useState<NoteFilters>({
    ...EMPTY_NOTE_FILTERS,
    filter: initialMeetingId ? "meeting" : EMPTY_NOTE_FILTERS.filter,
    meetingId: initialMeetingId,
  });
  const [notes, setNotes] = useState<Note[]>([]);
  const [status, setStatus] = useState<NotesStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedSearch = useDebouncedValue(filters.search, 300);

  const params = useMemo<NoteListParams>(() => {
    const category =
      filters.filter === "meeting" || filters.filter === "personal"
        ? filters.filter
        : undefined;
    return {
      q: debouncedSearch.trim() || undefined,
      category,
      pinned: filters.filter === "pinned" ? true : undefined,
      tag: filters.tag || undefined,
      meetingId: filters.meetingId || undefined,
      sort: filters.sort,
      limit: NOTES_PAGE_SIZE,
    };
  }, [debouncedSearch, filters.filter, filters.tag, filters.meetingId, filters.sort]);

  const filtersRef = useRef(filters);
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const loadMoreControllerRef = useRef<AbortController | null>(null);

  const runQuery = useCallback((silent: boolean) => {
    if (silent) {
      setIsFetching(true);
    } else {
      setStatus("loading");
      setError(null);
    }
    setReloadKey((key) => key + 1);
  }, []);

  const refetch = useCallback(() => runQuery(false), [runQuery]);
  const refresh = useCallback(() => runQuery(true), [runQuery]);

  useEffect(() => {
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = null;

    const controller = new AbortController();
    notesApi
      .list({ ...params, page: 1 }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setNotes(response.items);
        setTotal(response.total);
        setPage(1);
        setStatus("ready");
        setError(null);
        setIsFetching(false);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return;
        setStatus("error");
        setError(messageFor(caught));
        setIsFetching(false);
      });

    return () => controller.abort();
  }, [params, reloadKey]);

  const loadMore = useCallback(() => {
    if (loadingMore || status !== "ready" || notes.length >= total) return;

    const controller = new AbortController();
    loadMoreControllerRef.current = controller;
    const nextPage = page + 1;
    setLoadingMore(true);

    notesApi
      .list({ ...params, page: nextPage }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setNotes((current) => {
          const seen = new Set(current.map((note) => note.id));
          return [...current, ...response.items.filter((note) => !seen.has(note.id))];
        });
        setTotal(response.total);
        setPage(nextPage);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return;
        setError(messageFor(caught));
      })
      .finally(() => {
        setLoadingMore(false);
        if (loadMoreControllerRef.current === controller) {
          loadMoreControllerRef.current = null;
        }
      });
  }, [loadingMore, status, notes.length, total, page, params]);

  const patchFilters = useCallback((patch: Partial<NoteFilters>) => {
    const current = filtersRef.current;
    const changed = (Object.keys(patch) as (keyof NoteFilters)[]).some(
      (key) => current[key] !== patch[key],
    );
    if (!changed) return;
    setFilters((value) => ({ ...value, ...patch }));
    setIsFetching(true);
  }, []);

  const setSearch = useCallback((value: string) => patchFilters({ search: value }), [patchFilters]);
  const setFilter = useCallback((value: NoteFilter) => patchFilters({ filter: value }), [patchFilters]);
  const setTag = useCallback((value: string) => patchFilters({ tag: value }), [patchFilters]);
  const setSort = useCallback((value: NoteSort) => patchFilters({ sort: value }), [patchFilters]);
  const clearFilters = useCallback(() => {
    patchFilters({
      search: "",
      filter: "all",
      tag: "",
      meetingId: "",
      sort: EMPTY_NOTE_FILTERS.sort,
    });
  }, [patchFilters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search.trim()) count += 1;
    if (filters.filter !== "all") count += 1;
    if (filters.tag) count += 1;
    if (filters.meetingId) count += 1;
    return count;
  }, [filters]);

  return {
    status,
    notes,
    total,
    hasMore: notes.length < total,
    loadingMore,
    isFetching,
    error,
    filters,
    activeFilterCount,
    setSearch,
    setFilter,
    setTag,
    setSort,
    clearFilters,
    loadMore,
    refetch,
    refresh,
  };
}

export default useNotes;
