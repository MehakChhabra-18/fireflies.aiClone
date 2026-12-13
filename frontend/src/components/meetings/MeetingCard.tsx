import { CalendarDays, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/common/Badge";
import { formatDuration, formatMeetingDate } from "@/lib/format";
import { cn } from "@/lib/cn";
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

export interface MeetingCardProps {
  meeting: Meeting;
  className?: string;
}

/** Row-style card used for recent meetings on Home and in the meetings list. */
export function MeetingCard({ meeting, className }: MeetingCardProps) {
  return (
    <Link
      href={`/meetings/${meeting.id}`}
      className={cn(
        "group flex items-center gap-3 rounded-xl border border-line bg-surface p-3.5",
        "transition-colors duration-150 hover:border-line-strong hover:bg-elevated",
        className,
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-accent-ink">
        <CalendarDays className="h-4 w-4" aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium text-ink">{meeting.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-faint">
          <span>{formatMeetingDate(meeting.startsAt)}</span>
          <span className="h-1 w-1 rounded-full bg-line-strong" aria-hidden />
          <span>{formatDuration(meeting.durationMinutes)}</span>
          <span className="h-1 w-1 rounded-full bg-line-strong" aria-hidden />
          <span>
            {meeting.participantCount} participant{meeting.participantCount === 1 ? "" : "s"}
          </span>
        </span>
      </span>

      <Badge tone={statusTone[meeting.status]}>{statusLabel[meeting.status]}</Badge>

      <ChevronRight
        className="h-4 w-4 shrink-0 text-ink-faint transition-transform duration-150 group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

export default MeetingCard;
