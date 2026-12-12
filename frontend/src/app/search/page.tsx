import type { Metadata } from "next";

import { SearchPage } from "@/components/search/SearchPage";

export const metadata: Metadata = { title: "Search" };

export const instant = false;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = Array.isArray(q) ? (q[0] ?? "") : (q ?? "");
  return <SearchPage initialQuery={query} />;
}
