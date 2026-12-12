"use client";

import { CalendarDays, RefreshCw, SearchX, Video } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { MeetingRow, MEETING_ROW_GRID } from "@/components/meetings/MeetingRow";
import type { MeetingsStatus } from "@/hooks/useMeetings";
import { localDateKey } from "@/lib/dailyBriefs";
import { cn } from "@/lib/cn";
import type { Meeting } from "@/types/meeting";

const SKELETON_ROWS = 6;

function groupLabel(dateKey: string): string {
  const today = localDateKey();
  const yesterday = localDateKey(new Date(Date.now() - 86_400_000));
  if (dateKey === today) return "Today";
  if (dateKey === yesterday) return "Yesterday";
  const date = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

export interface MeetingsListProps {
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

function ListSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div
        aria-hidden
        className={cn(
          "hidden border-b border-line bg-elevated/60 px-4 py-2.5 text-[11px] font-medium tracking-wide text-ink-faint",
          MEETING_ROW_GRID,
        )}
      >
        <span>Meeting</span>
        <span>Participants</span>
        <span>Duration</span>
        <span>Status</span>
        <span className="sr-only">Actions</span>
      </div>
      <ul className="divide-y divide-line" aria-hidden>
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <li key={index} className="px-4 py-3.5">
            <div className="app-skeleton h-9 rounded-lg" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The library table with its loading, empty, error and pagination states. */
export function MeetingsList({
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
}: MeetingsListProps) {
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
      <div className={className}>
        <ListSkeleton />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className={className}>
        <EmptyState
          icon={RefreshCw}
          title="Couldn't load your meetings"
          description={
            error
              ? `The API responded with ${error}. Make sure the FastAPI server is running on port 8000.`
              : "Make sure the FastAPI server is running on port 8000."
          }
          action={
            <Button
              variant="secondary"
              onClick={onRetry}
              icon={<RefreshCw className="h-4 w-4" />}
            >
              Retry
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
            title="No meetings match your filters"
            description="Try a different search term, participant or date range."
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
            description="Create your first meeting to start building the library. You can import a transcript or attach a recording afterwards."
            action={
              <Button
                variant="primary"
                icon={<Video className="h-4 w-4" />}
                onClick={onCreate}
              >
                New meeting
              </Button>
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div
          className={cn(
            "hidden border-b border-line bg-elevated/60 px-4 py-2.5 text-[11px] font-medium tracking-wide text-ink-faint",
            MEETING_ROW_GRID,
          )}
        >
          <span>Meeting</span>
          <span>Participants</span>
          <span>Duration</span>
          <span>Status</span>
          <span className="sr-only">Actions</span>
        </div>

        {groups.map(([dateKey, groupMeetings]) => (
          <section key={dateKey}>
            <div className="flex items-center gap-2 border-b border-line bg-elevated/35 px-4 py-2">
              <CalendarDays className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
              <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-dim">
                {dateKey === "unknown" ? "Undated" : groupLabel(dateKey)}
              </h2>
              <span className="text-[11px] text-ink-faint">{groupMeetings.length}</span>
            </div>
            <ul className="divide-y divide-line">
              {groupMeetings.map((meeting) => (
                <MeetingRow
                  key={meeting.id}
                  meeting={meeting}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </ul>
          </section>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
          <span className="text-[12px] text-ink-faint">
            Showing {meetings.length} of {total} meeting{total === 1 ? "" : "s"}
          </span>
          {hasMore ? (
            <Button
              variant="secondary"
              size="sm"
              loading={loadingMore}
              onClick={onLoadMore}
            >
              Load more
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default MeetingsList;
