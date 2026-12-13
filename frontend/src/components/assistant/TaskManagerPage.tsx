"use client";

import {
  CalendarDays,
  Check,
  ChevronDown,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";

import { AssistantPill } from "@/components/assistant/AssistantPill";
import { QuickAskBar } from "@/components/assistant/QuickAskBar";
import { Button } from "@/components/common/Button";
import { Dropdown } from "@/components/common/Dropdown";
import { Modal } from "@/components/common/Modal";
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
  updatePersonalTask,
} from "@/lib/personalTasks";
import { cn } from "@/lib/cn";
import type { ActionItemStatus } from "@/types/meeting";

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

interface EditTaskState {
  row: TaskRow;
  title: string;
  dueDate: string;
  status: ActionItemStatus;
  completed: boolean;
}

const editFieldClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint hover:border-line-strong focus:border-accent/60";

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
  const {
    tasks: meetingTasks,
    status,
    error,
    setTaskStatus,
    updateTask,
    deleteTask,
  } = useAllActionItems();
  const personalTasks = usePersonalTasks();
  const [tab, setTab] = useState<Tab>("mine");
  const [groupBy, setGroupBy] = useState<GroupBy>("created");
  const [adding, setAdding] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [editing, setEditing] = useState<EditTaskState | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState<TaskRow | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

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

  const openEdit = (row: TaskRow) => {
    setEditError(null);
    setEditing({
      row,
      title: row.title,
      dueDate: row.dueDate ?? "",
      status: row.meetingTask?.status ?? (row.completed ? "done" : "open"),
      completed: row.completed,
    });
  };

  const saveEdit = async () => {
    if (!editing || savingEdit) return;
    const title = editing.title.trim();
    if (!title) {
      setEditError("Task title is required.");
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    try {
      if (editing.row.kind === "personal") {
        updatePersonalTask(editing.row.id, {
          title,
          dueDate: editing.dueDate || null,
          completed: editing.completed,
        });
      } else if (editing.row.meetingTask) {
        await updateTask(editing.row.meetingTask, {
          title,
          dueDate: editing.dueDate || null,
          status: editing.status,
        });
      }
      toast.success("Task updated", title);
      setEditing(null);
    } catch (caught: unknown) {
      setEditError(caught instanceof Error ? caught.message : "Could not update the task.");
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting || deletingBusy) return;
    setDeletingBusy(true);
    try {
      if (deleting.kind === "personal") {
        deletePersonalTask(deleting.id);
      } else if (deleting.meetingTask) {
        await deleteTask(deleting.meetingTask);
      }
      toast.success("Task deleted", deleting.title);
      setDeleting(null);
    } catch (caught: unknown) {
      toast.error(
        "Could not delete task",
        caught instanceof Error ? caught.message : "Please try again.",
      );
    } finally {
      setDeletingBusy(false);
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
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        aria-label={`Edit ${row.title}`}
                        title="Edit task"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-control hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(row)}
                        aria-label={`Delete ${row.title}`}
                        title="Delete task"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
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

      {editing ? (
        <Modal
          open
          onClose={() => {
            if (!savingEdit) setEditing(null);
          }}
          title="Edit task"
          description="Update the title, due date or status. Changes save immediately."
          size="md"
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setEditing(null)}
                disabled={savingEdit}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => void saveEdit()}
                loading={savingEdit}
              >
                Save changes
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div>
              <label
                htmlFor="task-edit-title"
                className="block text-[12px] font-medium text-ink-dim"
              >
                Title
              </label>
              <input
                id="task-edit-title"
                value={editing.title}
                maxLength={255}
                onChange={(event) => {
                  setEditing({ ...editing, title: event.target.value });
                  setEditError(null);
                }}
                className={`${editFieldClass} mt-1.5`}
              />
            </div>

            <div>
              <label
                htmlFor="task-edit-due"
                className="flex items-baseline justify-between gap-2 text-[12px] font-medium text-ink-dim"
              >
                Due date
                <span className="text-[11.5px] font-normal text-ink-faint">Optional</span>
              </label>
              <input
                id="task-edit-due"
                type="date"
                value={editing.dueDate}
                onChange={(event) => setEditing({ ...editing, dueDate: event.target.value })}
                className={`${editFieldClass} mt-1.5`}
              />
            </div>

            {editing.row.kind === "personal" ? (
              <label className="flex items-center gap-2 text-[13px] text-ink-dim">
                <input
                  type="checkbox"
                  checked={editing.completed}
                  onChange={(event) =>
                    setEditing({ ...editing, completed: event.target.checked })
                  }
                  className="h-4 w-4 rounded border-line bg-surface accent-accent"
                />
                Completed
              </label>
            ) : (
              <div>
                <label
                  htmlFor="task-edit-status"
                  className="block text-[12px] font-medium text-ink-dim"
                >
                  Status
                </label>
                <select
                  id="task-edit-status"
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as ActionItemStatus,
                    })
                  }
                  className={`${editFieldClass} mt-1.5`}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            )}

            {editError ? (
              <p
                role="alert"
                className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger"
              >
                {editError}
              </p>
            ) : null}
          </div>
        </Modal>
      ) : null}

      {deleting ? (
        <Modal
          open
          onClose={() => {
            if (!deletingBusy) setDeleting(null);
          }}
          title="Delete task"
          description="This action cannot be undone."
          size="sm"
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setDeleting(null)}
                disabled={deletingBusy}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => void confirmDelete()}
                loading={deletingBusy}
              >
                Delete task
              </Button>
            </>
          }
        >
          <p className="text-[13px] leading-relaxed text-ink-dim">
            “{deleting.title}” will be removed{" "}
            {deleting.kind === "meeting"
              ? "from this meeting"
              : "from your personal tasks"}
            .
          </p>
        </Modal>
      ) : null}
    </div>
  );
}

export default TaskManagerPage;
