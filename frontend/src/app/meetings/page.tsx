import type { Metadata } from "next";
import { Suspense } from "react";

import { MeetingsPage } from "@/components/meetings/MeetingsPage";
import type { MeetingFilters } from "@/hooks/useMeetings";

export const metadata: Metadata = { title: "Meetings" };

type MeetingsSearchParams = Promise<{
  import?: string | string[];
  channel?: string | string[];
  new?: string | string[];
  mode?: string | string[];
  q?: string | string[];
  participant?: string | string[];
  topic?: string | string[];
  start?: string | string[];
  end?: string | string[];
  sort?: string | string[];
}>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

/** URL data is read inside Suspense so the route can stream instantly. */
async function MeetingsRoute({ searchParams }: { searchParams: MeetingsSearchParams }) {
  const params = await searchParams;
  const openImport = first(params.import) === "1";
  const openCreate = first(params.new) === "1";
  const initialImportSource = first(params.mode) === "paste" ? "paste" : "file";
  const channelParam = first(params.channel);
  const initialChannel =
    channelParam === "all" || channelParam === "voice" ? channelParam : "my";
  const initialFilters: Partial<MeetingFilters> = {
    search: first(params.q),
    participant: first(params.participant),
    topic: first(params.topic),
    startDate: first(params.start),
    endDate: first(params.end),
    sort: first(params.sort) === "oldest" ? "oldest" : "newest",
  };

  return (
    <MeetingsPage
      initialImportOpen={openImport}
      initialChannel={initialChannel}
      initialCreateOpen={openCreate}
      initialImportSource={initialImportSource}
      initialFilters={initialFilters}
    />
  );
}

export default function Page({ searchParams }: { searchParams: MeetingsSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="px-6 py-8 text-[13px] text-ink-faint" role="status">
          Loading meetings…
        </div>
      }
    >
      <MeetingsRoute searchParams={searchParams} />
    </Suspense>
  );
}
