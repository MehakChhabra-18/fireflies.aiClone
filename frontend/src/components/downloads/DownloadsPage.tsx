"use client";

import { Download, FileDown, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { useToast } from "@/components/common/Toast";
import { exportsApi, meetingsApi } from "@/lib/api";
import { formatMeetingDate } from "@/lib/format";
import type { Meeting } from "@/types/meeting";

type DownloadsStatus = "loading" | "ready" | "error";

export function DownloadsPage() {
  const toast = useToast();
  const [status, setStatus] = useState<DownloadsStatus>("loading");
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    meetingsApi
      .list({ sort: "newest", limit: 50 }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setMeetings(response.items);
        setStatus("ready");
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setError(reason instanceof Error ? reason.message : "Unable to load your meetings.");
        setStatus("error");
      });
    return () => controller.abort();
  }, [reloadKey]);

  const retry = () => {
    setStatus("loading");
    setError(null);
    setReloadKey((key) => key + 1);
  };

  const download = (meeting: Meeting) => {
    exportsApi.download(meeting.id, "meeting-pdf");
    toast.success("Download started", `Generating the PDF packet for "${meeting.title}".`);
  };

  return (
    <div className="mx-auto w-full max-w-[1000px] px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">Downloads</h1>
          <p className="mt-1 max-w-[560px] text-[14px] leading-relaxed text-ink-dim">
            Download a formatted meeting packet, or open a meeting to export its transcript and
            summary.
          </p>
        </div>
        <Link
          href="/meetings"
          className="flex h-9 items-center rounded-lg border border-line bg-elevated px-3.5 text-[13px] font-medium text-ink transition-colors hover:border-line-strong"
        >
          All meetings
        </Link>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
        {status === "loading" ? (
          <div className="space-y-3 p-4" aria-hidden>
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="app-skeleton h-[58px] rounded-lg" />
            ))}
          </div>
        ) : status === "error" ? (
          <div className="p-6">
            <EmptyState
              icon={RefreshCw}
              title="Couldn't load downloads"
              description={error ?? "Make sure the FastAPI server is running on port 8000."}
              action={
                <Button variant="secondary" onClick={retry}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : meetings.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Download}
              title="Nothing to download yet"
              description="Create or import a meeting and its packet will appear here."
              action={
                <Link
                  href="/meetings"
                  className="inline-flex h-9 items-center rounded-lg bg-accent px-3.5 text-sm font-medium text-white transition-colors hover:bg-accent-strong"
                >
                  Go to meetings
                </Link>
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/70">
            {meetings.map((meeting) => (
              <li
                key={meeting.id}
                className="flex flex-wrap items-center gap-3 px-4 py-3.5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2f80ed] text-[16px] font-bold text-white">
                  M
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-ink">{meeting.title}</p>
                  <p className="mt-0.5 text-[12px] text-ink-faint">
                    {formatMeetingDate(meeting.startsAt)} · {meeting.durationMinutes} min
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<FileDown className="h-3.5 w-3.5" aria-hidden />}
                  onClick={() => download(meeting)}
                >
                  PDF packet
                </Button>
                <Link
                  href={`/meetings/${meeting.id}`}
                  className="flex h-8 items-center rounded-lg px-2.5 text-[13px] font-medium text-ink-dim transition-colors hover:bg-elevated hover:text-ink"
                >
                  Open
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default DownloadsPage;
