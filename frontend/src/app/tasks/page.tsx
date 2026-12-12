import type { Metadata } from "next";

import { TaskManagerPage } from "@/components/assistant/TaskManagerPage";

export const metadata: Metadata = { title: "Task Manager" };

export default function Page() {
  return <TaskManagerPage />;
}
