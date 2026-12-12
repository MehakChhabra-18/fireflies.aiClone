"use client";

import { CalendarDays, Loader2, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useClickOutside } from "@/hooks/useClickOutside";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { isAbortError, meetingsApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatMeetingDate } from "@/lib/format";
import type { NoteMeeting } from "@/types/note";

export interface MeetingSelectorProps {
  value: NoteMeeting | null;
  onChange: (meeting: NoteMeeting | null) => void;
  disabled?: boolean;
  id?: string;
}

/** Searchable meeting picker. Results come from the existing meetings API. */
export function MeetingSelector({ value, onChange, disabled = false, id }: MeetingSelectorProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<NoteMeeting[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounced = useDebouncedValue(query, 250);

  useClickOutside(containerRef, () => setOpen(false), open);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();

    meetingsApi
      .list(
        {
          search: debounced.trim() || undefined,
          sort: "newest",
          limit: 8,
        },
        controller.signal,
      )
      .then((response) => {
        if (controller.signal.aborted) return;
        setResults(
          response.items.map((meeting) => ({
            id: meeting.id,
            title: meeting.title,
            startsAt: meeting.startsAt,
          })),
        );
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return;
        setError(caught instanceof Error ? caught.message : "Could not load meetings");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [open, debounced]);

  const openAndLoad = () => {
    setOpen(true);
    setLoading(true);
    setError(null);
  };

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-ink">
          <CalendarDays className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-ink">{value.title}</p>
          <p className="text-[11.5px] text-ink-faint">{formatMeetingDate(value.startsAt)}</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          disabled={disabled}
          aria-label="Unlink meeting"
          className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-white/[0.06] hover:text-ink disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div
        className={cn(
          "flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-accent/60",
          disabled && "opacity-60",
        )}
      >
        <Search className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
        <input
          id={id}
          type="text"
          value={query}
          disabled={disabled}
          placeholder="Search meetings to link…"
          onFocus={() => openAndLoad()}
          onChange={(event) => {
            setQuery(event.target.value);
            openAndLoad();
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-faint"
        />
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-faint" aria-hidden /> : null}
      </div>

      {open ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-lg border border-line bg-overlay p-1 shadow-2xl shadow-black/40 app-pop">
          {error ? (
            <p role="alert" className="px-3 py-2 text-[12.5px] text-danger">
              {error}
            </p>
          ) : results.length === 0 && !loading ? (
            <p className="px-3 py-2 text-[12.5px] text-ink-faint">No meetings found.</p>
          ) : (
            <ul className="max-h-56 overflow-y-auto">
              {results.map((meeting) => (
                <li key={meeting.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(meeting);
                      setOpen(false);
                      setQuery("");
                    }}
                    className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] text-ink">{meeting.title}</span>
                      <span className="block text-[11px] text-ink-faint">
                        {formatMeetingDate(meeting.startsAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default MeetingSelector;
