import type { Metadata } from "next";

import { MeetingPrepPage } from "@/components/assistant/MeetingPrepPage";

export const metadata: Metadata = { title: "Meeting Prep" };

export default function Page() {
  return <MeetingPrepPage />;
}
