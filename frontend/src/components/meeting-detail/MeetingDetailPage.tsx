"use client";

import { AlertCircle, ArrowLeft, RotateCw } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/common/Button";
import { MeetingDetailContent } from "@/components/meeting-detail/MeetingDetailContent";
import { MeetingDetailSkeleton } from "@/components/meeting-detail/MeetingDetailSkeleton";
import { useMeetingDetail } from "@/hooks/useMeetingDetail";

export interface MeetingDetailPageProps {
  meetingId: string;
  /** Playhead to start at, from a `?t=` link such as an AskFred citation. */
  initialSeconds?: number;
}

/** Route container: loading, error and not-found states around the detail view. */
export function MeetingDetailPage({ meetingId, initialSeconds = 0 }: MeetingDetailPageProps) {
  const detail = useMeetingDetail(meetingId);
  const { state } = detail;

  if (state.status === "loading") return <MeetingDetailSkeleton />;

  if (state.status === "error") {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-danger/10 text-danger">
          <AlertCircle className="h-5 w-5" aria-hidden />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-ink">
          {state.notFound ? "Meeting not found" : "Couldn't load this meeting"}
        </h1>
        <p role="alert" className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-ink-faint">
          {state.notFound
            ? "It may have been deleted. Head back to your meetings library."
            : state.message}
        </p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <Link
            href="/meetings"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-elevated px-3.5 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-overlay"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to meetings
          </Link>
          {state.notFound ? null : (
            <Button variant="primary" icon={<RotateCw className="h-4 w-4" aria-hidden />} onClick={detail.retry}>
              Try again
            </Button>
          )}
        </div>
      </div>
    );
  }

  return <MeetingDetailContent data={state.data} detail={detail} initialSeconds={initialSeconds} />;
}

export default MeetingDetailPage;
