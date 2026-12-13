import type { Metadata } from "next";

import { VoiceAgentsPage } from "@/components/voice/VoiceAgentsPage";

export const metadata: Metadata = { title: "Voice Agents" };

export default function Page() {
  return <VoiceAgentsPage />;
}
