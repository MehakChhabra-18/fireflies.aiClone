export interface PersonalTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  dueDate: string | null;
}

const STORAGE_KEY = "fireflies-personal-tasks";
const CHANGE_EVENT = "fireflies:personal-tasks-changed";
const EMPTY_TASKS: PersonalTask[] = [];

let cachedRaw: string | null | undefined;
let cachedTasks: PersonalTask[] = EMPTY_TASKS;

function isTask(value: unknown): value is PersonalTask {
  if (!value || typeof value !== "object") return false;
  const task = value as Record<string, unknown>;
  return (
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    typeof task.completed === "boolean" &&
    typeof task.createdAt === "string" &&
    (task.dueDate === null || typeof task.dueDate === "string")
  );
}

function parseTasks(raw: string | null): PersonalTask[] {
  if (!raw) return EMPTY_TASKS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_TASKS;
    return parsed
      .filter(isTask)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return EMPTY_TASKS;
  }
}

export function getPersonalTasksSnapshot(): PersonalTask[] {
  if (typeof window === "undefined") return EMPTY_TASKS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY_TASKS;
  }
  if (raw === cachedRaw) return cachedTasks;
  cachedRaw = raw;
  cachedTasks = parseTasks(raw);
  return cachedTasks;
}

export function subscribePersonalTasks(callback: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const listener = () => callback();
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function writeTasks(tasks: PersonalTask[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    return;
  }
  cachedRaw = undefined;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function addPersonalTask(title: string, dueDate: string | null = null): void {
  const clean = title.trim();
  if (!clean) return;
  const task: PersonalTask = {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: clean.slice(0, 240),
    completed: false,
    createdAt: new Date().toISOString(),
    dueDate,
  };
  writeTasks([task, ...getPersonalTasksSnapshot()]);
}

export function togglePersonalTask(taskId: string): void {
  writeTasks(
    getPersonalTasksSnapshot().map((task) =>
      task.id === taskId ? { ...task, completed: !task.completed } : task,
    ),
  );
}

export function updatePersonalTask(
  taskId: string,
  patch: { title?: string; completed?: boolean; dueDate?: string | null },
): void {
  writeTasks(
    getPersonalTasksSnapshot().map((task) => {
      if (task.id !== taskId) return task;
      const next = { ...task };
      if (patch.title !== undefined) {
        const clean = patch.title.trim();
        if (clean) next.title = clean.slice(0, 240);
      }
      if (patch.completed !== undefined) next.completed = patch.completed;
      if (patch.dueDate !== undefined) next.dueDate = patch.dueDate;
      return next;
    }),
  );
}

export function deletePersonalTask(taskId: string): void {
  writeTasks(getPersonalTasksSnapshot().filter((task) => task.id !== taskId));
}
