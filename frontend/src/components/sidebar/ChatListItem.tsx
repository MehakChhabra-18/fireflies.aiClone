"use client";

import { MoreHorizontal, Pin, PinOff, Trash2 } from "lucide-react";
import Link from "next/link";

import { Dropdown } from "@/components/common/Dropdown";
import { useToast } from "@/components/common/Toast";
import { deleteChat, setChatPinned } from "@/lib/chatHistory";
import { cn } from "@/lib/cn";
import type { StoredChat } from "@/types/chat";

export interface ChatListItemProps {
  chat: StoredChat;
  onNavigate?: () => void;
  active?: boolean;
}

/** One saved AskFred conversation with pin/delete actions on hover. */
export function ChatListItem({ chat, onNavigate, active = false }: ChatListItemProps) {
  const toast = useToast();

  return (
    <li className="group/chat relative">
      <Link
        href={`/chat?chat=${encodeURIComponent(chat.id)}`}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-7 items-center gap-2 rounded-md pl-[9px] pr-9 text-[15px]",
          active
            ? "bg-control/50 text-ink-dim"
            : "text-ink-faint transition-colors hover:bg-elevated hover:text-ink",
        )}
        title={chat.title}
      >
        <span className="truncate">{chat.title}</span>
        {chat.pinned ? (
          <Pin className="h-3 w-3 shrink-0 rotate-45 text-accent-ink" aria-label="Pinned" />
        ) : null}
      </Link>

      <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-focus-within/chat:opacity-100 group-hover/chat:opacity-100">
        <Dropdown
          align="end"
          width={184}
          items={[
            {
              id: "pin",
              label: chat.pinned ? "Unpin chat" : "Pin chat",
              icon: chat.pinned ? PinOff : Pin,
              onSelect: () => {
                setChatPinned(chat.id, !chat.pinned);
                toast.success(
                  chat.pinned ? "Chat unpinned" : "Chat pinned",
                  chat.title,
                );
              },
            },
            {
              id: "delete",
              label: "Delete chat",
              icon: Trash2,
              danger: true,
              separatorBefore: true,
              onSelect: () => {
                if (!window.confirm(`Delete "${chat.title}"?`)) return;
                deleteChat(chat.id);
                toast.success("Chat deleted", chat.title);
              },
            },
          ]}
          trigger={({ ref, onClick, "aria-expanded": expanded, "aria-controls": controls }) => (
            <button
              ref={ref}
              type="button"
              onClick={onClick}
              aria-expanded={expanded}
              aria-controls={controls}
              aria-label={`Actions for ${chat.title}`}
              className="flex h-7 w-7 items-center justify-center rounded-md bg-surface/90 text-ink-faint transition-colors hover:bg-control hover:text-ink"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden />
            </button>
          )}
        />
      </div>
    </li>
  );
}

export default ChatListItem;
