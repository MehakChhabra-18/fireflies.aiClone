"use client";

import { ArrowUp, ChevronRight, RefreshCw, SearchX, Video } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { MeetingContextMenu } from "@/components/meetings/MeetingContextMenu";
import type { MeetingsStatus } from "@/hooks/useMeetings";
import { localDateKey } from "@/lib/dailyBriefs";
import { cn } from "@/lib/cn";
import { formatMeetingDate } from "@/lib/format";
import type { Meeting, MeetingStatus } from "@/types/meeting";

const statusTone: Record<MeetingStatus, "success" | "accent" | "danger"> = {
  processed: "success",
  processing: "accent",
  failed: "danger",
};

const statusLabel: Record<MeetingStatus, string> = {
  processed: "Processed",
  processing: "Processing",
  failed: "Failed",
};

function dateLabel(key: string): string {
  if (key === "unknown") return "Undated";
  const date = new Date(`${key}T00:00:00`);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

function participantLabel(meeting: Meeting): string {
  const names = meeting.participants.slice(0, 2).map((person) => person.name);
  if (names.length === 0) {
    return `${meeting.participantCount} participant${meeting.participantCount === 1 ? "" : "s"}`;
  }
  const extra = Math.max(0, meeting.participantCount - names.length);
  return `${names.join(", ")}${extra > 0 ? ` +${extra}` : ""}`;
}

export interface MeetingsChannelListProps {
  status: MeetingsStatus;
  meetings: Meeting[];
  total: number;
  hasMore: boolean;
  loadingMore: boolean;
  error: string | null;
  activeFilterCount: number;
  onEdit: (meeting: Meeting) => void;
  onDelete: (meeting: Meeting) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onClearFilters: () => void;
  onCreate: () => void;
  className?: string;
}

export function MeetingsChannelList({
  status,
  meetings,
  total,
  hasMore,
  loadingMore,
  error,
  activeFilterCount,
  onEdit,
  onDelete,
  onLoadMore,
  onRetry,
  onClearFilters,
  onCreate,
  className,
}: MeetingsChannelListProps) {
  const groups = useMemo(() => {
    const map = new Map<string, Meeting[]>();
    for (const meeting of meetings) {
      const date = new Date(meeting.startsAt);
      const key = Number.isNaN(date.getTime()) ? "unknown" : localDateKey(date);
      const bucket = map.get(key) ?? [];
      bucket.push(meeting);
      map.set(key, bucket);
    }
    return [...map.entries()];
  }, [meetings]);

  if (status === "loading") {
    return (
      <div className={cn("space-y-3", className)} aria-hidden>
        {[0, 1, 2].map((row) => (
          <div key={row} className="app-skeleton h-[76px] rounded-xl" />
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className={className}>
        <EmptyState
          icon={RefreshCw}
          title="Couldn't load your meetings"
          description={error ?? "Make sure the FastAPI server is running on port 8000."}
          action={
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          }
        />
      </div>
    );
  }

  if (meetings.length === 0) {
    return (
      <div className={className}>
        {activeFilterCount > 0 ? (
          <EmptyState
            icon={SearchX}
            title="No meetings match these filters"
            description="Try a different title search, participant, topic or date range."
            action={
              <Button variant="secondary" onClick={onClearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Video}
            title="No meetings yet"
            description="Create a meeting or import a transcript to start building the library."
            action={
              <Button variant="primary" onClick={onCreate}>
                New meeting
              </Button>
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className={cn("space-y-5", className)}>
      {groups.map(([dateKey, groupMeetings]) => (
        <section key={dateKey}>
          <div className="flex items-center gap-2.5 pb-2.5">
            <h2 className="text-[13px] font-semibold text-ink">{dateLabel(dateKey)}</h2>
            <span className="ml-auto text-[11.5px] text-ink-faint">
              {groupMeetings.length} meeting{groupMeetings.length === 1 ? "" : "s"}
            </span>
          </div>

          <ul className="space-y-2">
            {groupMeetings.map((meeting) => (
              <li key={meeting.id} className="group relative">
                <Link
                  href={`/meetings/${meeting.id}`}
                  className="flex items-center gap-3.5 rounded-xl border border-line bg-surface px-4 py-3.5 transition-colors hover:border-accent/40 hover:bg-elevated/60"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#2f80ed] text-[17px] font-bold text-white">
                    M
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-2 text-[14.5px] font-semibold text-ink">
                      <span className="truncate">{meeting.title}</span>
                      {meeting.status !== "processed" ? (
                        <Badge tone={statusTone[meeting.status]}>
                          {statusLabel[meeting.status]}
                        </Badge>
                      ) : null}
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
                    </span>
                    <span
                      className="mt-1 block truncate text-[12.5px] text-ink-faint"
                      title={meeting.participants.map((person) => person.name).join(", ")}
                    >
                      {formatMeetingDate(meeting.startsAt)} · {meeting.durationMinutes} min ·{" "}
                      {participantLabel(meeting)}
                    </span>
                  </span>
                  <ArrowUp className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                </Link>
                <div className="absolute right-10 top-3 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                  <MeetingContextMenu meeting={meeting} onEdit={onEdit} onDelete={onDelete} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="flex flex-col items-center gap-2 py-3">
        <p className="text-[12px] text-ink-faint">
          Showing {meetings.length} of {total} meeting{total === 1 ? "" : "s"}
        </p>
        {hasMore ? (
          <Button variant="secondary" size="sm" loading={loadingMore} onClick={onLoadMore}>
            Load more
          </Button>
        ) : (
          <p className="text-[12px] text-ink-faint">You&apos;ve reached the end of your meetings.</p>
        )}
      </div>
    </div>
  );
}

export default MeetingsChannelList;
