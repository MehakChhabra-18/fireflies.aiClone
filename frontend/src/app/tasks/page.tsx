import type { Metadata } from "next";
import { ListChecks } from "lucide-react";

import { PagePlaceholder } from "@/components/common/PagePlaceholder";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <PagePlaceholder
      title="Tasks"
      description="Action items detected across your meetings, with owners, due dates and status."
      icon={ListChecks}
    />
  );
}
