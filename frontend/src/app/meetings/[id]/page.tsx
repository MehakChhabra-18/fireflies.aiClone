import type { Metadata } from "next";

import { MeetingDetailPage } from "@/components/meeting-detail/MeetingDetailPage";

export const metadata: Metadata = { title: "Meeting" };

// The detail view loads its data in the browser, so this route is allowed to block navigation.
export const instant = false;

function parseStartSeconds(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const seconds = Number(raw);
  return Number.isFinite(seconds) && seconds >= 0 ? Math.floor(seconds) : 0;
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const { id } = await params;
  const { t } = await searchParams;
  return <MeetingDetailPage key={id} meetingId={id} initialSeconds={parseStartSeconds(t)} />;
}
