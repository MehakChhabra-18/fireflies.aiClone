import type { Metadata } from "next";

import { SchedulerPage } from "@/components/assistant/SchedulerPage";

export const metadata: Metadata = { title: "Scheduler" };

export default function Page() {
  return <SchedulerPage />;
}
