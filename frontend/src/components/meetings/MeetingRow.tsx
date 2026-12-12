"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/common/Avatar";
import { MeetingContextMenu } from "@/components/meetings/MeetingContextMenu";
import { MeetingStatusBadge } from "@/components/meetings/MeetingStatusBadge";
import { cn } from "@/lib/cn";
import { formatDuration, formatMeetingDate } from "@/lib/format";
import type { Meeting } from "@/types/meeting";

/** Column template shared by the list header and every row. */
export const MEETING_ROW_GRID =
  "lg:grid lg:grid-cols-[minmax(0,1fr)_236px_74px_98px_36px] lg:items-center lg:gap-4";

const AVATAR_SLOTS = 3;

export interface MeetingRowProps {
  meeting: Meeting;
  onEdit: (meeting: Meeting) => void;
  onDelete: (meeting: Meeting) => void;
}

/** One row of the meetings library. */
export function MeetingRow({ meeting, onEdit, onDelete }: MeetingRowProps) {
  const visibleParticipants = meeting.participants.slice(0, AVATAR_SLOTS);
  const overflow = Math.max(0, meeting.participantCount - AVATAR_SLOTS);
  const namedParticipants = meeting.participants
    .slice(0, 2)
    .map((person) => person.name)
    .join(", ");
  const moreCount = Math.max(0, meeting.participantCount - 2);

  return (
    <li className="relative px-4 py-3 transition-colors hover:bg-white/[0.025]">
      <div className={cn("grid gap-2.5", MEETING_ROW_GRID)}>
        {/* Title, time and topics */}
        <div className="min-w-0 pr-9 lg:pr-0">
          <p className="truncate text-[13.5px] font-medium leading-tight text-ink">
            <Link
              href={`/meetings/${meeting.id}`}
              className="rounded-sm transition-colors hover:text-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            >
              {meeting.title}
            </Link>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-faint">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3 w-3" aria-hidden />
              {formatMeetingDate(meeting.startsAt)}
            </span>
            <span className="h-1 w-1 rounded-full bg-line-strong lg:hidden" aria-hidden />
            <span className="lg:hidden">{formatDuration(meeting.durationMinutes)}</span>
            <span className="h-1 w-1 rounded-full bg-line-strong lg:hidden" aria-hidden />
            <span className="lg:hidden">
              {meeting.participantCount} participant
              {meeting.participantCount === 1 ? "" : "s"}
            </span>
          </p>
          {meeting.topics.length > 0 ? (
            <div className="mt-1.5 hidden flex-wrap gap-1.5 xl:flex">
              {meeting.topics.slice(0, 3).map((topic) => (
                <span
                  key={topic}
                  className="rounded border border-line bg-elevated px-1.5 py-0.5 text-[10.5px] lowercase text-ink-faint"
                >
                  {topic}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Participants */}
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0 -space-x-1.5" aria-hidden>
            {visibleParticipants.map((person) => (
              <Avatar key={person.id} name={person.name} size="sm" />
            ))}
            {overflow > 0 ? (
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-elevated text-[10px] font-medium text-ink-dim ring-1 ring-line">
                +{overflow}
              </span>
            ) : null}
          </span>
          <span className="truncate text-[12.5px] text-ink-dim">
            {namedParticipants}
            {moreCount > 0 ? <span className="text-ink-faint"> +{moreCount}</span> : null}
          </span>
        </div>

        {/* Duration (column on desktop, meta line on mobile) */}
        <div className="hidden text-[12.5px] text-ink-dim lg:block">
          {formatDuration(meeting.durationMinutes)}
        </div>

        {/* Status */}
        <div className="hidden lg:block">
          <MeetingStatusBadge status={meeting.status} />
        </div>

        {/* Context menu */}
        <div className="absolute right-2.5 top-2.5 lg:static lg:justify-self-end">
          <MeetingContextMenu meeting={meeting} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
    </li>
  );
}

export default MeetingRow;
