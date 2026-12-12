"use client";

import { CalendarDays, Check, Loader2, Pencil } from "lucide-react";

import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { cn } from "@/lib/cn";
import { formatDueDate } from "@/lib/format";
import type { ActionItem, ActionItemStatus } from "@/types/meeting";

const statusLabel: Record<ActionItemStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  done: "Done",
};

const statusTone: Record<ActionItemStatus, "neutral" | "accent" | "success"> = {
  open: "neutral",
  in_progress: "accent",
  done: "success",
};

export interface ActionItemRowProps {
  item: ActionItem;
  pending: boolean;
  onToggleDone: () => void;
  onEdit: () => void;
}

/** One task: completion toggle, text, assignee, due date and status. */
export function ActionItemRow({ item, pending, onToggleDone, onEdit }: ActionItemRowProps) {
  const done = item.status === "done";
  const due = formatDueDate(item.dueDate);

  return (
    <li className="flex items-start gap-3 rounded-lg border border-line bg-elevated/50 px-3 py-2.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Reopen "${item.title}"` : `Mark "${item.title}" completed`}
        onClick={onToggleDone}
        disabled={pending}
        className={cn(
          "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-wait",
          done ? "border-success bg-success text-white" : "border-line-strong hover:border-accent",
        )}
      >
        {pending ? (
          <Loader2 className="h-3 w-3 animate-spin text-ink-faint" aria-hidden />
        ) : done ? (
          <Check className="h-3 w-3" aria-hidden />
        ) : null}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-[13px] font-medium leading-snug",
            done ? "text-ink-faint line-through" : "text-ink",
          )}
        >
          {item.title}
        </p>
        {item.description ? (
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-faint">{item.description}</p>
        ) : null}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] text-ink-faint">
          {item.assignee ? (
            <span className="inline-flex items-center gap-1.5">
              <Avatar name={item.assignee.name} size="sm" className="h-5 w-5 text-[9px]" />
              {item.assignee.name}
            </span>
          ) : (
            <span>Unassigned</span>
          )}
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3 w-3" aria-hidden />
            {due ?? "No due date"}
          </span>
          <Badge tone={statusTone[item.status]}>{statusLabel[item.status]}</Badge>
        </div>
      </div>

      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit "${item.title}"`}
        className="-m-1 shrink-0 rounded-md p-1.5 text-ink-faint transition-colors hover:bg-white/[0.06] hover:text-ink"
      >
        <Pencil className="h-3.5 w-3.5" aria-hidden />
      </button>
    </li>
  );
}

export default ActionItemRow;
