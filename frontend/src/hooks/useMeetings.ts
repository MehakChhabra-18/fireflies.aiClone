"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { isAbortError, meetingsApi } from "@/lib/api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type {
  Meeting,
  MeetingCreateInput,
  MeetingListParams,
  MeetingUpdateInput,
  SortOption,
} from "@/types/meeting";

/** Rows fetched per request; the seeded library (8) spans two pages. */
export const MEETINGS_PAGE_SIZE = 6;

export interface MeetingFilters {
  search: string;
  participant: string;
  topic: string;
  startDate: string;
  endDate: string;
  sort: SortOption;
}

export const EMPTY_FILTERS: MeetingFilters = {
  search: "",
  participant: "",
  topic: "",
  startDate: "",
  endDate: "",
  sort: "newest",
};

export type MeetingsStatus = "loading" | "ready" | "error";

export interface UseMeetingsResult {
  status: MeetingsStatus;
  meetings: Meeting[];
  total: number;
  page: number;
  hasMore: boolean;
  loadingMore: boolean;
  /** True while a filter change is in flight (the list stays visible). */
  isFetching: boolean;
  error: string | null;
  filters: MeetingFilters;
  activeFilterCount: number;
  setSearch: (value: string) => void;
  setParticipant: (value: string) => void;
  setTopic: (value: string) => void;
  setStartDate: (value: string) => void;
  setEndDate: (value: string) => void;
  setSort: (value: SortOption) => void;
  clearFilters: () => void;
  loadMore: () => void;
  /** Full reload showing skeletons (error retry). */
  refetch: () => void;
  /** Silent reload that keeps the current rows on screen. */
  refresh: () => void;
  createMeeting: (input: MeetingCreateInput) => Promise<Meeting>;
  updateMeeting: (meetingId: string, input: MeetingUpdateInput) => Promise<Meeting>;
  deleteMeeting: (meetingId: string) => Promise<void>;
}

function messageFor(error: unknown): string {
  return error instanceof Error ? error.message : "Unable to reach the server";
}

/**
 * Owns the meetings query: debounced search, filters, sorting, pagination
 * and the create/update/delete mutations that keep the list in sync.
 *
 * State is only ever updated from event handlers and promise callbacks,
 * never synchronously from an effect body.
 */
export function useMeetings(initialFilters: Partial<MeetingFilters> = {}): UseMeetingsResult {
  const [filters, setFilters] = useState<MeetingFilters>({
    ...EMPTY_FILTERS,
    ...initialFilters,
  });
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [status, setStatus] = useState<MeetingsStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedSearch = useDebouncedValue(filters.search, 300);

  const params = useMemo<MeetingListParams>(
    () => ({
      search: debouncedSearch.trim() || undefined,
      participant: filters.participant || undefined,
      topic: filters.topic || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
      sort: filters.sort,
      limit: MEETINGS_PAGE_SIZE,
    }),
    [debouncedSearch, filters.participant, filters.topic, filters.startDate, filters.endDate, filters.sort],
  );

  /** Latest committed filters, readable from event handlers. */
  const filtersRef = useRef(filters);
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  /** In-flight "load more" request, cancelled whenever the query changes. */
  const loadMoreControllerRef = useRef<AbortController | null>(null);

  // Reloads page 1; `silent` keeps the existing rows visible while it runs.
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

  // Page 1 query. State updates happen inside the promise callbacks.
  useEffect(() => {
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = null;

    const controller = new AbortController();

    meetingsApi
      .list({ ...params, page: 1 }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setMeetings(response.items);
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
    if (loadingMore || status !== "ready") return;
    if (meetings.length >= total) return;

    const controller = new AbortController();
    loadMoreControllerRef.current = controller;
    const nextPage = page + 1;
    setLoadingMore(true);

    meetingsApi
      .list({ ...params, page: nextPage }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return; // the query changed mid-flight
        setMeetings((current) => {
          const seen = new Set(current.map((meeting) => meeting.id));
          return [...current, ...response.items.filter((item) => !seen.has(item.id))];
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
  }, [loadingMore, status, meetings.length, total, page, params]);

  // ---- filter setters (event handlers) ---------------------------------
  /** Applies a patch and flags the query as in flight when it really changed. */
  const patchFilters = useCallback((patch: Partial<MeetingFilters>) => {
    const current = filtersRef.current;
    const changed = (Object.keys(patch) as (keyof MeetingFilters)[]).some(
      (key) => current[key] !== patch[key],
    );
    if (!changed) return;
    setFilters((value) => ({ ...value, ...patch }));
    setIsFetching(true);
  }, []);

  const setSearch = useCallback(
    (value: string) => patchFilters({ search: value }),
    [patchFilters],
  );
  const setParticipant = useCallback(
    (value: string) => patchFilters({ participant: value }),
    [patchFilters],
  );
  const setTopic = useCallback(
    (value: string) => patchFilters({ topic: value }),
    [patchFilters],
  );
  const setStartDate = useCallback(
    (value: string) => patchFilters({ startDate: value }),
    [patchFilters],
  );
  const setEndDate = useCallback(
    (value: string) => patchFilters({ endDate: value }),
    [patchFilters],
  );
  const setSort = useCallback(
    (value: SortOption) => patchFilters({ sort: value }),
    [patchFilters],
  );
  const clearFilters = useCallback(() => {
    patchFilters({
      search: "",
      participant: "",
      topic: "",
      startDate: "",
      endDate: "",
      sort: EMPTY_FILTERS.sort,
    });
  }, [patchFilters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search.trim()) count += 1;
    if (filters.participant) count += 1;
    if (filters.topic) count += 1;
    if (filters.startDate) count += 1;
    if (filters.endDate) count += 1;
    return count;
  }, [filters]);

  // ---- mutations --------------------------------------------------------
  const createMeeting = useCallback(
    async (input: MeetingCreateInput): Promise<Meeting> => {
      const created = await meetingsApi.create(input);
      refresh();
      return created;
    },
    [refresh],
  );

  const updateMeeting = useCallback(
    async (meetingId: string, input: MeetingUpdateInput): Promise<Meeting> => {
      const updated = await meetingsApi.update(meetingId, input);
      setMeetings((current) =>
        current.map((meeting) => (meeting.id === meetingId ? updated : meeting)),
      );
      refresh();
      return updated;
    },
    [refresh],
  );

  const deleteMeeting = useCallback(
    async (meetingId: string): Promise<void> => {
      await meetingsApi.remove(meetingId);
      setMeetings((current) => current.filter((meeting) => meeting.id !== meetingId));
      setTotal((current) => Math.max(0, current - 1));
      refresh();
    },
    [refresh],
  );

  return {
    status,
    meetings,
    total,
    page,
    hasMore: meetings.length < total,
    loadingMore,
    isFetching,
    error,
    filters,
    activeFilterCount,
    setSearch,
    setParticipant,
    setTopic,
    setStartDate,
    setEndDate,
    setSort,
    clearFilters,
    loadMore,
    refetch,
    refresh,
    createMeeting,
    updateMeeting,
    deleteMeeting,
  };
}

export default useMeetings;
