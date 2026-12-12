import type { Metadata } from "next";

import { MeetingsPage } from "@/components/meetings/MeetingsPage";

export const metadata: Metadata = { title: "Meetings" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ import?: string | string[] }>;
}) {
  const { import: importParam } = await searchParams;
  const openImport = (Array.isArray(importParam) ? importParam[0] : importParam) === "1";
  return <MeetingsPage initialImportOpen={openImport} />;
}
