"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { Dropdown } from "@/components/common/Dropdown";
import { cn } from "@/lib/cn";
import type { Meeting } from "@/types/meeting";

export interface MeetingContextMenuProps {
  meeting: Meeting;
  onEdit: (meeting: Meeting) => void;
  onDelete: (meeting: Meeting) => void;
}

/** Per-row action menu (edit / delete). */
export function MeetingContextMenu({ meeting, onEdit, onDelete }: MeetingContextMenuProps) {
  return (
    <Dropdown
      align="end"
      width={196}
      items={[
        { id: "edit", label: "Edit meeting", icon: Pencil, onSelect: () => onEdit(meeting) },
        {
          id: "delete",
          label: "Delete meeting",
          icon: Trash2,
          danger: true,
          separatorBefore: true,
          onSelect: () => onDelete(meeting),
        },
      ]}
      trigger={(props) => (
        <button
          ref={props.ref}
          type="button"
          onClick={props.onClick}
          aria-expanded={props["aria-expanded"]}
          aria-haspopup={props["aria-haspopup"]}
          aria-controls={props["aria-controls"]}
          aria-label={`Actions for ${meeting.title}`}
          className={cn(
            "rounded-md p-1.5 text-ink-faint transition-colors hover:bg-white/[0.07] hover:text-ink",
            props.open && "bg-white/[0.07] text-ink",
          )}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden />
        </button>
      )}
    />
  );
}

export default MeetingContextMenu;
