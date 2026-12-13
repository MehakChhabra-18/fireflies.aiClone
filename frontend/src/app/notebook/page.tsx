import type { Metadata } from "next";

import { NotebookPage } from "@/components/notebook/NotebookPage";

export const metadata: Metadata = { title: "Notebook" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ meetingId?: string | string[] }>;
}) {
  const { meetingId } = await searchParams;
  const initialMeetingId = Array.isArray(meetingId) ? (meetingId[0] ?? "") : (meetingId ?? "");
  return <NotebookPage initialMeetingId={initialMeetingId} />;
}
