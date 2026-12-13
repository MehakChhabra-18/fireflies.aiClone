"use client";

import { ListChecks, Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/common/Button";
import { useToast } from "@/components/common/Toast";
import { ActionItemModal, type ActionItemFormValues } from "@/components/meeting-detail/ActionItemModal";
import { ActionItemRow } from "@/components/meeting-detail/ActionItemRow";
import type {
  ActionItem,
  ActionItemCreateInput,
  ActionItemUpdateInput,
  Participant,
} from "@/types/meeting";

export interface ActionItemsSectionProps {
  items: ActionItem[];
  participants: Participant[];
  onCreate: (input: ActionItemCreateInput) => Promise<ActionItem>;
  onUpdate: (itemId: string, input: ActionItemUpdateInput) => Promise<ActionItem>;
  onDelete: (itemId: string) => Promise<void>;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function toPayload(values: ActionItemFormValues): ActionItemCreateInput {
  return {
    title: values.title.trim(),
    description: values.description.trim() || null,
    assigneeId: values.assigneeId || null,
    dueDate: values.dueDate || null,
    status: values.status,
  };
}

/** Action items for the meeting: add, edit, complete and reopen. */
export function ActionItemsSection({
  items,
  participants,
  onCreate,
  onUpdate,
  onDelete,
}: ActionItemsSectionProps) {
  const toast = useToast();
  const [modal, setModal] = useState<ActionItem | "new" | null>(null);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set());

  const openCount = items.filter((item) => item.status !== "done").length;

  const setPending = (itemId: string, pending: boolean) => {
    setPendingIds((current) => {
      const next = new Set(current);
      if (pending) next.add(itemId);
      else next.delete(itemId);
      return next;
    });
  };

  const toggleDone = async (item: ActionItem) => {
    const nextStatus = item.status === "done" ? "open" : "done";
    setPending(item.id, true);
    try {
      await onUpdate(item.id, { status: nextStatus });
      toast.success(nextStatus === "done" ? "Marked as completed" : "Task reopened", item.title);
    } catch (error: unknown) {
      toast.error("Could not update the task", messageOf(error, "Please try again."));
    } finally {
      setPending(item.id, false);
    }
  };

  const save = async (values: ActionItemFormValues) => {
    if (modal === "new") {
      const created = await onCreate(toPayload(values));
      toast.success("Action item added", created.title);
      return;
    }
    if (modal) {
      const updated = await onUpdate(modal.id, toPayload(values));
      toast.success("Action item updated", updated.title);
    }
  };

  const remove = async () => {
    if (!modal || modal === "new") return;
    await onDelete(modal.id);
    toast.success("Action item deleted", modal.title);
  };

  return (
    <section aria-labelledby="action-items-heading">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ListChecks className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
          <h3 id="action-items-heading" className="text-[12px] font-semibold uppercase tracking-wider text-ink-faint">
            Action items
          </h3>
          {items.length > 0 ? (
            <span className="text-[11.5px] text-ink-faint">
              {openCount} open · {items.length} total
            </span>
          ) : null}
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon={<Plus className="h-3.5 w-3.5" aria-hidden />}
          onClick={() => setModal("new")}
        >
          Add
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-line px-4 py-6 text-center text-[12.5px] leading-relaxed text-ink-faint">
          No action items yet. Add one, or generate an AI summary to pull tasks out of the transcript.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <ActionItemRow
              key={item.id}
              item={item}
              pending={pendingIds.has(item.id)}
              onToggleDone={() => void toggleDone(item)}
              onEdit={() => setModal(item)}
            />
          ))}
        </ul>
      )}

      {modal !== null ? (
        <ActionItemModal
          key={modal === "new" ? "new" : modal.id}
          item={modal === "new" ? null : modal}
          participants={participants}
          onClose={() => setModal(null)}
          onSave={save}
          onDelete={modal === "new" ? undefined : remove}
        />
      ) : null}
    </section>
  );
}

export default ActionItemsSection;
