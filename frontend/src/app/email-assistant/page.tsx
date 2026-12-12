import type { Metadata } from "next";

import { EmailAssistantPage } from "@/components/assistant/EmailAssistantPage";

export const metadata: Metadata = { title: "Email Assistant" };

export default function Page() {
  return <EmailAssistantPage />;
}
