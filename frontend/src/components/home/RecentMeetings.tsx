"use client";

import { CalendarDays, RefreshCw, Video } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { SectionHeading } from "@/components/common/SectionHeading";
import { MeetingCard } from "@/components/meetings/MeetingCard";
import { useRecentMeetings } from "@/hooks/useRecentMeetings";

function MeetingListSkeleton() {
  return (
    <ul className="flex flex-col gap-2.5" aria-hidden>
      {[0, 1, 2].map((row) => (
        <li key={row} className="app-skeleton h-[74px] rounded-xl" />
      ))}
    </ul>
  );
}

/** Recent meetings section with loading, empty and error states. */
export function RecentMeetings() {
  const { status, meetings, error, refetch } = useRecentMeetings(4);

  return (
    <section aria-labelledby="recent-meetings-heading" className="mt-10">
      <SectionHeading
        id="recent-meetings-heading"
        title="Recent meetings"
        description="Your latest captures, transcripts and summaries."
        action={
          <Link
            href="/meetings"
            className="text-[13px] text-ink-dim transition-colors hover:text-ink"
          >
            View all →
          </Link>
        }
      />

      <div className="mt-4">
        {status === "loading" ? <MeetingListSkeleton /> : null}

        {status === "error" ? (
          <EmptyState
            icon={RefreshCw}
            title="Couldn't reach the backend"
            description={
              error
                ? `The API responded with ${error}. Start the FastAPI server on port 8000 and try again.`
                : "Start the FastAPI server on port 8000 and try again."
            }
            action={
              <Button variant="secondary" onClick={refetch} icon={<RefreshCw className="h-4 w-4" />}>
                Retry
              </Button>
            }
          />
        ) : null}

        {status === "ready" && meetings.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No meetings yet"
            description="Import a transcript or create a meeting and FireFlies AI Clone will keep its notes, decisions and action items in one place."
            action={
              <Link
                href="/meetings?import=1"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3.5 text-sm font-medium text-white transition-colors hover:bg-accent-strong"
              >
                <Video className="h-4 w-4" aria-hidden />
                Import a transcript
              </Link>
            }
          />
        ) : null}

        {status === "ready" && meetings.length > 0 ? (
          <ul className="flex flex-col gap-2.5">
            {meetings.map((meeting) => (
              <li key={meeting.id}>
                <MeetingCard meeting={meeting} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export default RecentMeetings;
