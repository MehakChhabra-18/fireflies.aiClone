"use client";

import { useSyncExternalStore } from "react";

import {
  getPersonalTasksSnapshot,
  subscribePersonalTasks,
  type PersonalTask,
} from "@/lib/personalTasks";

const SERVER_SNAPSHOT: PersonalTask[] = [];

export function usePersonalTasks(): PersonalTask[] {
  return useSyncExternalStore(
    subscribePersonalTasks,
    getPersonalTasksSnapshot,
    () => SERVER_SNAPSHOT,
  );
}

export default usePersonalTasks;
