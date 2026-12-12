"use client";

import { CalendarDays, FileText, MessageSquareText, Search, Tag, User, Video } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { SearchInput } from "@/components/common/SearchInput";
import { Spinner } from "@/components/common/Spinner";
import { formatDuration, formatMeetingDate } from "@/lib/format";
import { isAbortError, searchApi } from "@/lib/api";
import type { SearchMatchKind, SearchResult } from "@/types/search";

const KIND_LABELS: Record<SearchMatchKind, string> = {
  title: "Title",
  participant: "Person",
  transcript: "Transcript",
  summary: "Summary",
  topic: "Topic",
};

const KIND_ICONS: Record<SearchMatchKind, typeof FileText> = {
  title: Video,
  participant: User,
  transcript: MessageSquareText,
  summary: FileText,
  topic: Tag,
};

type Status = "idle" | "loading" | "ready" | "error";

export interface SearchPageProps {
  initialQuery: string;
}

/** Global search route: query box + grouped, navigable meeting hits. */
export function SearchPage({ initialQuery }: SearchPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery.trim());
  const [results, setResults] = useState<SearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<Status>(initialQuery.trim() ? "loading" : "idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const needle = submitted.trim();
    if (!needle) return;

    const controller = new AbortController();
    searchApi
      .search(needle, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setResults(response.items);
        setTotal(response.total);
        setStatus("ready");
        setError(null);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return;
        setStatus("error");
        setError(caught instanceof Error ? caught.message : "Search failed. Please try again.");
      });

    return () => controller.abort();
  }, [submitted]);

  const runSearch = useCallback((value: string) => {
    const needle = value.trim();
    if (!needle) return;
    setSubmitted(needle);
    setStatus("loading");
    window.history.replaceState(null, "", `/search?q=${encodeURIComponent(needle)}`);
  }, []);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runSearch(query);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-elevated text-accent-ink">
            <Search className="h-4.5 w-4.5" aria-hidden />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-ink">Search</h1>
            <p className="text-[12.5px] text-ink-faint">
              Titles, participants, transcripts, summaries and topics — searched in the database.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-5 flex gap-2">
          <SearchInput
            value={query}
            onValueChange={setQuery}
            placeholder="Search your meetings…"
            aria-label="Search all meetings"
            className="max-w-2xl"
          />
          <Button type="submit" variant="primary" disabled={!query.trim()}>
            Search
          </Button>
        </form>
      </header>

      <div className="mt-6">
        {status === "idle" ? (
          <EmptyState
            icon={Search}
            title="Search your meeting intelligence"
            description="Try a person, a topic such as “checkout”, a decision, or a phrase from a transcript."
          />
        ) : null}

        {status === "loading" ? (
          <div className="flex items-center gap-2 py-10 text-[13px] text-ink-faint">
            <Spinner label="Searching" />
            Searching for “{submitted}”…
          </div>
        ) : null}

        {status === "error" ? (
          <EmptyState
            icon={Search}
            title="Search failed"
            description={error ?? "The backend could not be reached."}
            action={
              <Button variant="secondary" onClick={() => runSearch(submitted)}>
                Try again
              </Button>
            }
          />
        ) : null}

        {status === "ready" ? (
          <>
            <p className="text-[12.5px] text-ink-faint" role="status">
              {total} {total === 1 ? "meeting" : "meetings"} matched “{submitted}”
              {total > results.length ? ` (showing ${results.length})` : ""}.
            </p>

            {results.length === 0 ? (
              <EmptyState
                className="mt-4"
                icon={Search}
                title="No matches"
                description="Nothing in your saved meetings mentions that. Try a shorter phrase or a different spelling."
              />
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {results.map((result) => (
                  <li
                    key={result.meetingId}
                    className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/meetings/${result.meetingId}`}
                          className="text-[14.5px] font-medium text-ink transition-colors hover:text-accent-ink"
                        >
                          {result.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-faint">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3 w-3" aria-hidden />
                            {formatMeetingDate(result.startsAt)}
                          </span>
                          <span>{formatDuration(result.durationMinutes)}</span>
                          <span className="truncate">
                            {result.participants.slice(0, 4).join(", ")}
                            {result.participants.length > 4 ? "…" : ""}
                          </span>
                        </div>
                      </div>
                      <Link
                        href={`/meetings/${result.meetingId}`}
                        className="text-[12.5px] text-accent-ink hover:underline"
                      >
                        Open meeting →
                      </Link>
                    </div>

                    <ul className="mt-3 flex flex-col gap-1.5">
                      {result.matches.map((match, index) => {
                        const Icon = KIND_ICONS[match.kind];
                        const href =
                          match.startSeconds !== null
                            ? `/meetings/${result.meetingId}?t=${match.startSeconds}`
                            : `/meetings/${result.meetingId}`;
                        return (
                          <li key={`${match.kind}-${index}`} className="flex items-start gap-2">
                            <Badge tone={match.kind === "transcript" ? "accent" : "neutral"}>
                              <Icon className="mr-1 h-3 w-3" aria-hidden />
                              {KIND_LABELS[match.kind]}
                            </Badge>
                            <div className="min-w-0 text-[12.5px] leading-relaxed text-ink-dim">
                              <Link href={href} className="hover:text-ink">
                                {match.label}
                              </Link>
                              {match.snippet ? (
                                <span className="text-ink-faint"> — {match.snippet}</span>
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}

export default SearchPage;
