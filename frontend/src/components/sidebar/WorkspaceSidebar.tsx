"use client";

import { Plus, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { ChatListItem } from "@/components/sidebar/ChatListItem";
import { SidebarLink } from "@/components/sidebar/SidebarLink";
import { useChats } from "@/hooks/useChats";
import { CONNECTORS_NAV, WORKSPACE_NAV } from "@/lib/constants";
import { cn } from "@/lib/cn";

function isActive(pathname: string, match?: string | string[]): boolean {
  if (!match) return false;
  const matches = Array.isArray(match) ? match : [match];
  return matches.some((value) =>
    value === "/" ? pathname === "/" : pathname.startsWith(value),
  );
}

/** Wide workspace column with creation, product shortcuts, chats and connectors. */
export function WorkspaceSidebar({
  onNavigate,
  compact = false,
}: {
  onNavigate?: () => void;
  compact?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const chats = useChats();

  const startNewChat = () => {
    onNavigate?.();
    if (pathname === "/") {
      window.dispatchEvent(new Event("fireflies:new-chat"));
      return;
    }
    try {
      window.sessionStorage.setItem("fireflies:new-chat", "1");
    } catch {
      // Navigation still opens the home composer if storage is unavailable.
    }
    router.push("/");
  };

  return (
    <aside
      aria-label="Workspace"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-line/70 bg-surface",
        compact ? "w-[300px] px-4" : "w-[332px] px-6",
      )}
    >
      <button
        type="button"
        onClick={startNewChat}
        className="mt-4 mr-5 flex h-11 items-center gap-5 rounded-[8px] bg-control px-3 text-left text-[15px] font-medium text-ink transition-colors hover:bg-control-hover"
      >
        <Plus className="h-[17px] w-[17px] text-ink-dim" aria-hidden />
        <span>New Chat</span>
      </button>

      <nav aria-label="Workspace shortcuts" className="mt-4 flex flex-col">
        {WORKSPACE_NAV.map((item) => (
          <SidebarLink
            key={`${item.label}-${item.href}`}
            item={item}
            active={isActive(pathname, item.activeMatch)}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="mr-5 mt-8 flex items-center justify-between pl-3 pr-0.5">
        <span className="text-[15px] font-medium tracking-[0.01em] text-ink-faint">Chats</span>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            router.push("/search");
          }}
          aria-label="Search chats"
          title="Search chats"
          className="flex h-7 w-7 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
        >
          <Search className="h-[17px] w-[17px]" aria-hidden />
        </button>
      </div>

      {chats.length === 0 ? (
        <p className="mt-6 px-3 text-[14.5px] text-ink-faint">No chats yet</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-0.5">
          {chats.slice(0, 8).map((chat) => (
            <ChatListItem key={chat.id} chat={chat} onNavigate={onNavigate} />
          ))}
        </ul>
      )}

      <div className="mt-auto pb-8">
        <SidebarLink
          item={CONNECTORS_NAV}
          active={isActive(pathname, CONNECTORS_NAV.activeMatch)}
          onNavigate={onNavigate}
        />
      </div>
    </aside>
  );
}

export default WorkspaceSidebar;
