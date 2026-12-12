"use client";

import { CalendarCheck2, CalendarDays, Plus, Video } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { AssistantPill } from "@/components/assistant/AssistantPill";
import { QuickAskBar } from "@/components/assistant/QuickAskBar";
import { isAbortError, meetingsApi } from "@/lib/api";
import { formatMeetingDate } from "@/lib/format";
import type { Meeting } from "@/types/meeting";

export function MeetingPrepPage() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [showIcons, setShowIcons] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    meetingsApi
      .list({ sort: "newest", limit: 100 }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        const now = Date.now();
        setMeetings(
          response.items
            .filter((meeting) => new Date(meeting.startsAt).getTime() >= now)
            .sort(
              (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
            ),
        );
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setStatus("error");
      });
    return () => controller.abort();
  }, []);

  const nextMeeting = useMemo(() => meetings[0] ?? null, [meetings]);

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-[1300px] flex-col px-4 py-8 sm:px-6">
      <AssistantPill icon={CalendarCheck2} title="Upcoming" />

      <div className="mt-10 grid flex-1 gap-10 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="flex flex-col items-center justify-center text-center">
          {status === "loading" ? (
            <div className="w-full max-w-md space-y-3" aria-hidden>
              <div className="app-skeleton mx-auto h-[52px] w-[52px] rounded-[10px]" />
              <div className="app-skeleton mx-auto h-6 w-2/3 rounded" />
              <div className="app-skeleton mx-auto h-4 w-1/2 rounded" />
            </div>
          ) : meetings.length === 0 ? (
            <>
              <span className="flex h-[52px] w-[52px] items-center justify-center rounded-[10px] bg-[linear-gradient(145deg,#3b2a86,#20154d)] text-accent-ink">
                <CalendarCheck2 className="h-6 w-6" aria-hidden />
              </span>
              <h1 className="mt-7 text-[24px] font-semibold tracking-tight text-ink">
                No upcoming meetings to prepare for
              </h1>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-dim">
                Review key takeaways from past meetings and get insights on participants.
              </p>
              <button
                type="button"
                onClick={() => router.push("/meetings?import=1")}
                className="mt-8 flex h-11 items-center gap-2 rounded-lg bg-[linear-gradient(145deg,#7c3aed,#6d28d9)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#6d28d9]"
              >
                <Plus className="h-4 w-4" aria-hidden />
                Capture
              </button>
            </>
          ) : (
            <div className="w-full max-w-xl text-left">
              <h1 className="text-[22px] font-semibold tracking-tight text-ink">
                Upcoming meetings
              </h1>
              <p className="mt-1 text-[13.5px] text-ink-faint">
                Prepare talking points and review past context before each call.
              </p>
              <ul className="mt-5 space-y-2.5">
                {meetings.map((meeting) => (
                  <li key={meeting.id}>
                    <Link
                      href={`/meetings/${meeting.id}`}
                      className="flex items-center gap-3 rounded-xl border border-line bg-elevated px-4 py-3 transition-colors hover:border-line-strong hover:bg-control/40"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">
                        <Video className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium text-ink">
                          {meeting.title}
                        </span>
                        <span className="block text-[12px] text-ink-faint">
                          {formatMeetingDate(meeting.startsAt)} · {meeting.participantCount} people
                        </span>
                      </span>
                      <span className="text-[12px] font-medium text-accent-ink">Prepare</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {status === "error" ? (
            <p role="alert" className="mt-4 text-[12.5px] text-danger">
              Could not load upcoming meetings. Check the backend and try again.
            </p>
          ) : null}
        </section>

        <aside className="justify-self-center xl:justify-self-end">
          <div className="w-full max-w-[360px] rounded-xl border border-line bg-elevated p-6 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">
              <CalendarDays className="h-5 w-5" aria-hidden />
            </span>
            {nextMeeting ? (
              <>
                <h2 className="mt-4 text-[15px] font-semibold text-ink">Next up</h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-dim">
                  {nextMeeting.title}
                </p>
                <p className="mt-1 text-[12px] text-ink-faint">
                  {formatMeetingDate(nextMeeting.startsAt)}
                </p>
                <Link
                  href={`/meetings/${nextMeeting.id}`}
                  className="mt-5 inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong"
                >
                  Open meeting
                </Link>
              </>
            ) : (
              <>
                <h2 className="mt-4 text-[15px] font-semibold text-ink">No upcoming meetings</h2>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-faint">
                  Meetings from your calendar show up here. Turn Fred on for any of them to take
                  notes.
                </p>
              </>
            )}
          </div>
        </aside>
      </div>

      <div className="mt-auto space-y-3 pt-8">
        {showIcons ? (
          <div className="flex flex-wrap justify-end gap-2 text-[12px] text-ink-faint">
            <span className="rounded-md border border-line bg-elevated px-2.5 py-1.5">Calendar</span>
            <span className="rounded-md border border-line bg-elevated px-2.5 py-1.5">Zoom</span>
            <span className="rounded-md border border-line bg-elevated px-2.5 py-1.5">Google Meet</span>
          </div>
        ) : null}
        <div className="flex items-end gap-3">
          <QuickAskBar
            placeholder="Ask about this meeting or add a talking point"
            className="max-w-[900px] flex-1"
          />
          <button
            type="button"
            onClick={() => setShowIcons((value) => !value)}
            className="mb-0.5 flex h-9 shrink-0 items-center rounded-md border border-line bg-elevated px-3 text-[12px] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
          >
            {showIcons ? "Hide icons" : "Show hidden icons"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default MeetingPrepPage;
