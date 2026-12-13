"use client";

import { useCallback, useEffect, useState } from "react";

import { isAbortError, meetingsApi } from "@/lib/api";
import type {
  ActionItem,
  ActionItemStatus,
  ActionItemUpdateInput,
} from "@/types/meeting";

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

  const updateTask = useCallback(
    async (task: MeetingTask, input: ActionItemUpdateInput) => {
      const updated = await meetingsApi.updateActionItem(task.id, input);
      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? { ...updated, meetingTitle: item.meetingTitle } : item,
        ),
      );
    },
    [],
  );

  const deleteTask = useCallback(async (task: MeetingTask) => {
    await meetingsApi.deleteActionItem(task.id);
    setTasks((current) => current.filter((item) => item.id !== task.id));
  }, []);

  return { tasks, status, error, setTaskStatus, updateTask, deleteTask };
}

export default useAllActionItems;
