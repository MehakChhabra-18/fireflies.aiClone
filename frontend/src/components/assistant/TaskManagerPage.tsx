"use client";

import {
  CalendarDays,
  Check,
  ChevronDown,
  ListTodo,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";

import { AssistantPill } from "@/components/assistant/AssistantPill";
import { QuickAskBar } from "@/components/assistant/QuickAskBar";
import { Dropdown } from "@/components/common/Dropdown";
import { useToast } from "@/components/common/Toast";
import {
  GmailIcon,
  NotionIcon,
  SlackIcon,
} from "@/components/sidebar/BrandIcons";
import { useAllActionItems, type MeetingTask } from "@/hooks/useAllActionItems";
import { usePersonalTasks } from "@/hooks/usePersonalTasks";
import { CURRENT_USER } from "@/lib/constants";
import { localDateKey } from "@/lib/dailyBriefs";
import { formatDueDate } from "@/lib/format";
import {
  addPersonalTask,
  deletePersonalTask,
  togglePersonalTask,
} from "@/lib/personalTasks";
import { cn } from "@/lib/cn";

type Tab = "mine" | "all";
type GroupBy = "created" | "due";

interface TaskRow {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  dueDate: string | null;
  kind: "personal" | "meeting";
  assigneeName: string | null;
  meetingTitle: string | null;
  meetingTask?: MeetingTask;
}

function labelForDate(dateKey: string): string {
  const today = localDateKey();
  const yesterday = localDateKey(new Date(Date.now() - 86_400_000));
  const tomorrow = localDateKey(new Date(Date.now() + 86_400_000));
  if (dateKey === today) return "Today";
  if (dateKey === yesterday) return "Yesterday";
  if (dateKey === tomorrow) return "Tomorrow";
  return formatDueDate(dateKey) ?? dateKey;
}

function isMine(row: TaskRow): boolean {
  if (row.kind === "personal") return true;
  if (!row.assigneeName) return true;
  return row.assigneeName.toLowerCase().includes(CURRENT_USER.name.toLowerCase());
}

export function TaskManagerPage() {
  const toast = useToast();
  const { tasks: meetingTasks, status, error, setTaskStatus } = useAllActionItems();
  const personalTasks = usePersonalTasks();
  const [tab, setTab] = useState<Tab>("mine");
  const [groupBy, setGroupBy] = useState<GroupBy>("created");
  const [adding, setAdding] = useState(false);
  const [newTask, setNewTask] = useState("");

  const rows = useMemo<TaskRow[]>(() => {
    const personal: TaskRow[] = personalTasks.map((task) => ({
      id: task.id,
      title: task.title,
      completed: task.completed,
      createdAt: task.createdAt,
      dueDate: task.dueDate,
      kind: "personal",
      assigneeName: CURRENT_USER.name,
      meetingTitle: null,
    }));
    const meeting: TaskRow[] = meetingTasks.map((task) => ({
      id: task.id,
      title: task.title,
      completed: task.status === "done",
      createdAt: task.createdAt,
      dueDate: task.dueDate,
      kind: "meeting",
      assigneeName: task.assignee?.name ?? null,
      meetingTitle: task.meetingTitle,
      meetingTask: task,
    }));
    return [...personal, ...meeting];
  }, [meetingTasks, personalTasks]);

  const filtered = useMemo(
    () => (tab === "mine" ? rows.filter(isMine) : rows),
    [rows, tab],
  );

  const groups = useMemo(() => {
    const map = new Map<string, TaskRow[]>();
    for (const row of filtered) {
      const key =
        groupBy === "created"
          ? localDateKey(new Date(row.createdAt))
          : row.dueDate
            ? localDateKey(new Date(`${row.dueDate}T00:00:00`))
            : "none";
      const current = map.get(key) ?? [];
      current.push(row);
      map.set(key, current);
    }
    return [...map.entries()].sort(([a], [b]) => {
      if (a === "none") return 1;
      if (b === "none") return -1;
      return groupBy === "created" ? b.localeCompare(a) : a.localeCompare(b);
    });
  }, [filtered, groupBy]);

  const addTask = (event: FormEvent) => {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) return;
    addPersonalTask(title);
    setNewTask("");
    setAdding(false);
    toast.success("Task added", title);
  };

  const toggleTask = async (row: TaskRow) => {
    if (row.kind === "personal") {
      togglePersonalTask(row.id);
      return;
    }
    if (!row.meetingTask) return;
    try {
      await setTaskStatus(row.meetingTask, row.completed ? "open" : "done");
    } catch (caught: unknown) {
      toast.error(
        "Could not update task",
        caught instanceof Error ? caught.message : "Please try again.",
      );
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-5xl flex-col px-4 py-8 sm:px-6">
      <AssistantPill icon={ListTodo} title="Task Manager" />

      <div className="mx-auto mt-10 w-full max-w-[900px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-md border border-line bg-elevated p-0.5">
            {(
              [
                ["mine", "My Tasks"],
                ["all", "All Tasks"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "h-8 rounded px-3 text-[12.5px] font-medium transition-colors",
                  tab === id ? "bg-control text-ink" : "text-ink-faint hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Dropdown
              align="end"
              width={210}
              items={[
                { id: "created", label: "Created date", onSelect: () => setGroupBy("created") },
                { id: "due", label: "Due date", onSelect: () => setGroupBy("due") },
              ]}
              trigger={({ ref, onClick, "aria-expanded": expanded, "aria-controls": controls }) => (
                <button
                  ref={ref}
                  type="button"
                  onClick={onClick}
                  aria-expanded={expanded}
                  aria-controls={controls}
                  className="flex h-9 items-center gap-2 rounded-md border border-line bg-elevated px-3 text-[12.5px] text-ink-dim transition-colors hover:border-line-strong"
                >
                  Group by <span className="font-medium text-ink">{groupBy === "created" ? "Created date" : "Due date"}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
                </button>
              )}
            />
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex h-9 items-center gap-1.5 rounded-md bg-[linear-gradient(145deg,#7c3aed,#6d28d9)] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#6d28d9]"
            >
              <Plus className="h-4 w-4" aria-hidden />
              New task
            </button>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-elevated px-4 py-3">
          <div className="flex items-center gap-2">
            <GmailIcon className="h-6 w-6" />
            <SlackIcon className="h-6 w-6" />
            <NotionIcon className="h-6 w-6" />
          </div>
          <p className="min-w-0 flex-1 text-[13px] text-ink-dim">
            Automatically send all your tasks to your work apps.
          </p>
          <Link href="/integrations" className="text-[12.5px] font-medium text-accent-ink hover:text-ink">
            Connect
          </Link>
        </div>

        <div className="mt-8 space-y-7">
          {status === "loading" ? <div className="app-skeleton h-16 rounded-xl" /> : null}
          {status === "error" ? (
            <p role="alert" className="text-[12.5px] text-danger">
              {error ?? "Could not load meeting tasks."}
            </p>
          ) : null}

          {groups.map(([dateKey, groupTasks]) => (
            <section key={dateKey}>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
                <h2 className="text-[13px] font-semibold text-ink">
                  {dateKey === "none" ? "No due date" : labelForDate(dateKey)}
                </h2>
                <span className="text-[12px] text-ink-faint">{groupTasks.length}</span>
              </div>

              <ul className="mt-2 overflow-hidden rounded-xl border border-line bg-elevated">
                {groupTasks.map((row) => (
                  <li
                    key={`${row.kind}-${row.id}`}
                    className="group flex items-center gap-3 border-b border-line/70 px-4 py-3 last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => void toggleTask(row)}
                      aria-label={row.completed ? `Reopen ${row.title}` : `Complete ${row.title}`}
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                        row.completed
                          ? "border-success/70 bg-success/20 text-success"
                          : "border-line-strong text-transparent hover:border-accent",
                      )}
                    >
                      <Check className="h-2.5 w-2.5" aria-hidden />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate text-[13px] font-medium",
                          row.completed ? "text-ink-faint line-through" : "text-ink",
                        )}
                      >
                        {row.title}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-ink-faint">
                        {row.kind === "meeting" ? (
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3 w-3" aria-hidden />
                            {row.meetingTitle}
                          </span>
                        ) : (
                          <span>Personal task</span>
                        )}
                        {row.assigneeName ? <span>· {row.assigneeName}</span> : null}
                        {row.dueDate ? <span>· Due {formatDueDate(row.dueDate)}</span> : null}
                      </p>
                    </div>
                    {row.kind === "personal" ? (
                      <button
                        type="button"
                        onClick={() => deletePersonalTask(row.id)}
                        aria-label={`Delete ${row.title}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-faint opacity-0 transition-colors hover:bg-danger/10 hover:text-danger group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>

              {dateKey === groups[0]?.[0] ? (
                <div className="mt-2">
                  {adding ? (
                    <form
                      onSubmit={addTask}
                      className="flex h-12 items-center gap-3 rounded-lg border border-line bg-elevated px-4"
                    >
                      <Plus className="h-4 w-4 text-ink-faint" aria-hidden />
                      <input
                        autoFocus
                        value={newTask}
                        onChange={(event) => setNewTask(event.target.value)}
                        placeholder="Task name"
                        className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-faint"
                      />
                      <button
                        type="submit"
                        className="rounded-md bg-accent px-2.5 py-1 text-[11.5px] font-medium text-white"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdding(false);
                          setNewTask("");
                        }}
                        aria-label="Cancel new task"
                        className="text-ink-faint hover:text-ink"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAdding(true)}
                      className="flex h-12 w-full items-center gap-3 rounded-lg border border-line bg-elevated px-4 text-[13px] text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                      New Task
                    </button>
                  )}
                </div>
              ) : null}
            </section>
          ))}

          {groups.length === 0 ? (
            <>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
                <h2 className="text-[13px] font-semibold text-ink">Today</h2>
                <span className="text-[12px] text-ink-faint">0</span>
              </div>
              {adding ? (
                <form
                  onSubmit={addTask}
                  className="mt-2 flex h-12 items-center gap-3 rounded-lg border border-line bg-elevated px-4"
                >
                  <Plus className="h-4 w-4 text-ink-faint" aria-hidden />
                  <input
                    autoFocus
                    value={newTask}
                    onChange={(event) => setNewTask(event.target.value)}
                    placeholder="Task name"
                    className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-faint"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-accent px-2.5 py-1 text-[11.5px] font-medium text-white"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdding(false)}
                    aria-label="Cancel new task"
                    className="text-ink-faint hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="mt-2 flex h-12 w-full items-center gap-3 rounded-lg border border-line bg-elevated px-4 text-[13px] text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  New Task
                </button>
              )}
            </>
          ) : null}
        </div>
      </div>

      <div className="sticky bottom-0 z-10 mx-auto mt-auto w-full max-w-[900px] bg-base/95 pt-8 pb-2 backdrop-blur">
        <QuickAskBar
          placeholder="Ask about your tasks or add a new one"
          suggestions={["Plan my day", "Add my to-dos for today"]}
        />
      </div>
    </div>
  );
}

export default TaskManagerPage;
