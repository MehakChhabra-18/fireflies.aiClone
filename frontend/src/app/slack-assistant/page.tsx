import type { Metadata } from "next";

import { SlackAssistantPage } from "@/components/assistant/SlackAssistantPage";

export const metadata: Metadata = { title: "Slack Assistant" };

export default function Page() {
  return <SlackAssistantPage />;
}
