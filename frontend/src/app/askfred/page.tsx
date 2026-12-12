import type { Metadata } from "next";

import { AskFredPage } from "@/components/askfred/AskFredPage";

export const metadata: Metadata = { title: "AskFred" };

export const instant = false;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; chat?: string | string[] }>;
}) {
  const { q, chat } = await searchParams;
  const question = Array.isArray(q) ? (q[0] ?? "") : (q ?? "");
  const chatId = Array.isArray(chat) ? (chat[0] ?? null) : (chat ?? null);
  return <AskFredPage initialQuestion={question} initialChatId={chatId} />;
}
