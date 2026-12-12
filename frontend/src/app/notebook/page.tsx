import type { Metadata } from "next";
import { NotebookPen } from "lucide-react";

import { PagePlaceholder } from "@/components/common/PagePlaceholder";

export const metadata: Metadata = { title: "Notebook" };

export default function NotebookPage() {
  return (
    <PagePlaceholder
      title="Notebook"
      description="A searchable collection of highlights, decisions and notes pulled out of your meetings."
      icon={NotebookPen}
    />
  );
}
