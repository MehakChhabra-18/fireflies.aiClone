import type { Metadata } from "next";
import { Puzzle } from "lucide-react";

import { PagePlaceholder } from "@/components/common/PagePlaceholder";

export const metadata: Metadata = { title: "Integrations" };

export default function IntegrationsPage() {
  return (
    <PagePlaceholder
      title="Integrations"
      description="Connect calendars, meeting tools and collaboration apps so Fireflies.ai Clone can capture automatically."
      icon={Puzzle}
    />
  );
}
