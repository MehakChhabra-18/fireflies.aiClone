import type { Metadata } from "next";

import { DailyBriefPage } from "@/components/assistant/DailyBriefPage";

export const metadata: Metadata = { title: "Daily Brief" };

export default function Page() {
  return <DailyBriefPage />;
}
