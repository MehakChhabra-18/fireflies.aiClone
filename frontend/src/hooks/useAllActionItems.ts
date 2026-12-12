"use client";

import { useCallback, useEffect, useState } from "react";

import { isAbortError, meetingsApi } from "@/lib/api";
import type { ActionItem, ActionItemStatus } from "@/types/meeting";

export interface MeetingTask extends ActionItem {
  meetingTitle: string;
}

export type MeetingTasksStatus = "loading" | "ready" | "error";

/** Flattens action items across the meeting library for the Task Manager. */
export function useAllActionItems() {
  const [tasks, setTasks] = useState<MeetingTask[]>([]);
  const [status, setStatus] = useState<MeetingTasksStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const meetings = await meetingsApi.list({ sort: "newest", limit: 100 }, controller.signal);
        const lists = await Promise.all(
          meetings.items.map((meeting) =>
            meetingsApi.actionItems(meeting.id, controller.signal).then((response) =>
              response.items.map((item) => ({ ...item, meetingTitle: meeting.title })),
            ),
          ),
        );
        if (controller.signal.aborted) return;
        setTasks(
          lists
            .flat()
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        );
        setStatus("ready");
      } catch (caught: unknown) {
        if (controller.signal.aborted || isAbortError(caught)) return;
        setError(caught instanceof Error ? caught.message : "Could not load meeting tasks");
        setStatus("error");
      }
    };

    void load();
    return () => controller.abort();
  }, []);

  const setTaskStatus = useCallback(async (task: MeetingTask, status: ActionItemStatus) => {
    const updated = await meetingsApi.updateActionItem(task.id, { status });
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? { ...updated, meetingTitle: item.meetingTitle } : item,
      ),
    );
  }, []);

  return { tasks, status, error, setTaskStatus };
}

export default useAllActionItems;
