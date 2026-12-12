import type { Metadata } from "next";

import { NotebookPage } from "@/components/notebook/NotebookPage";

export const metadata: Metadata = { title: "Notebook" };

export default function Page() {
  return <NotebookPage />;
}
