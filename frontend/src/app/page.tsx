import type { Metadata } from "next";

import { LandingPage } from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: { absolute: "AI Meeting NoteTaker - FireFlies AI Clone" },
  description:
    "Fireflies AI turns conversations into searchable meeting notes, action items, and summaries. Get started free.",
};

export default function Page() {
  return <LandingPage />;
}
