import type { Metadata } from "next";

import { AskFredPage } from "@/components/askfred/AskFredPage";

export const metadata: Metadata = { title: "AskFred" };

export const instant = false;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const question = Array.isArray(q) ? (q[0] ?? "") : (q ?? "");
  return <AskFredPage initialQuestion={question} />;
}
