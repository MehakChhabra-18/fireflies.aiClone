"use client";

import { ArrowUp, ArrowUpRight, RefreshCw, Video } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import type { MeetingsStatus } from "@/hooks/useRecentMeetings";
import { formatDateGroup, formatHomeMeetingDate } from "@/lib/format";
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

export interface HomeRecentMeetingsProps {
  status: MeetingsStatus;
  meetings: Meeting[];
  error: string | null;
  onRetry: () => void;
}

/** Recent meetings on Home, grouped by day with truthful meeting data. */
export function HomeRecentMeetings({
  status,
  meetings,
  error,
  onRetry,
}: HomeRecentMeetingsProps) {
  const groups = new Map<string, Meeting[]>();
  for (const meeting of meetings) {
    const key = new Date(meeting.startsAt).toDateString();
    const group = groups.get(key);
    if (group) group.push(meeting);
    else groups.set(key, [meeting]);
  }

  return (
    <section aria-label="Recent meetings" className="mt-[53px] w-full">
      {status === "ready" && meetings.length > 0 ? (
        <div className="space-y-6">
          {[...groups.entries()].map(([key, group]) => (
            <div key={key}>
              <h2 className="text-[15px] font-normal tracking-[0.01em] text-[#8f9fc4]">
                {formatDateGroup(group[0].startsAt)}
              </h2>
              <ul className="mt-[4px] space-y-2">
                {group.map((meeting) => (
                  <li key={meeting.id}>
                    <Link
                      href={`/meetings/${meeting.id}`}
                      className="group flex h-[77px] items-center gap-3 rounded-[12px] border border-[#2a2a2a] bg-[#181818] px-4 transition-colors hover:border-[#3a3a3a] hover:bg-[#1d1d1d]"
                    >
                      <span className="flex h-[39px] w-[39px] shrink-0 items-center justify-center rounded-[8px] bg-[#2f80ed] text-[16px] font-bold text-white">
                        M
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-[15.5px] font-semibold text-ink">
                            {meeting.title}
                          </span>
                          {meeting.hasAudio ? (
                            <ArrowUp
                              className="h-3.5 w-3.5 shrink-0 text-ink-faint"
                              aria-label="Recording attached"
                            />
                          ) : null}
                          {meeting.status !== "processed" ? (
                            <Badge tone={statusTone[meeting.status]}>
                              {statusLabel[meeting.status]}
                            </Badge>
                          ) : null}
                        </span>
                        <span className="mt-1 block truncate text-[12.5px] text-ink-faint">
                          {formatHomeMeetingDate(meeting.startsAt)}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-ink-faint transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <>
          <h2 className="text-[15px] font-normal tracking-[0.01em] text-[#8f9fc4]">
            Recent meetings
          </h2>

          <div className="mt-3">
            {status === "loading" ? (
              <ul className="space-y-2" aria-hidden>
                {[0, 1, 2].map((row) => (
                  <li key={row} className="app-skeleton h-[77px] rounded-[12px]" />
                ))}
              </ul>
            ) : null}

            {status === "error" ? (
              <div className="rounded-[12px] border border-[#2a2a2a] bg-[#181818] px-5 py-6 text-center">
                <RefreshCw className="mx-auto h-5 w-5 text-ink-faint" aria-hidden />
                <p className="mt-3 text-[13.5px] font-medium text-ink">
                  Couldn&apos;t load recent meetings
                </p>
                <p className="mx-auto mt-1 max-w-[380px] text-[12.5px] leading-relaxed text-ink-faint">
                  {error ?? "Make sure the FastAPI server is running on port 8000."}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden />}
                  onClick={onRetry}
                >
                  Try again
                </Button>
              </div>
            ) : null}

            {status === "ready" && meetings.length === 0 ? (
              <div className="rounded-[12px] border border-[#2a2a2a] bg-[#181818] px-5 py-6 text-center">
                <Video className="mx-auto h-5 w-5 text-ink-faint" aria-hidden />
                <p className="mt-3 text-[13.5px] font-medium text-ink">No meetings yet</p>
                <p className="mx-auto mt-1 max-w-[380px] text-[12.5px] leading-relaxed text-ink-faint">
                  Import a recording or create a meeting and its notes, decisions and action items
                  will appear here.
                </p>
                <Link
                  href="/meetings?import=1"
                  className="mt-4 inline-flex h-8 items-center rounded-lg bg-accent px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-accent-strong"
                >
                  Import a recording
                </Link>
              </div>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}

export default HomeRecentMeetings;
