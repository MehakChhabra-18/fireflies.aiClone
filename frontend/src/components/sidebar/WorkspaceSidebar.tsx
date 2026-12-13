"use client";

import { Plus, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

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
  const searchParams = useSearchParams();
  const activeChatId = searchParams.get("chat");
  const chats = useChats();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filteredChats = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return chats;
    return chats.filter((chat) => chat.title.toLowerCase().includes(needle));
  }, [chats, query]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  const startNewChat = () => {
    onNavigate?.();
    if (pathname === "/chat") {
      // Already in the New Chat workspace: reset it in place.
      window.dispatchEvent(new Event("fireflies:new-chat"));
      return;
    }
    router.push("/chat");
  };

  const toggleSearch = () => {
    setSearchOpen((open) => {
      if (open) setQuery("");
      return !open;
    });
  };

  return (
    <aside
      aria-label="Workspace"
      className={cn(
        "flex h-full shrink-0 flex-col overflow-y-auto overscroll-contain border-r border-line/70 bg-sidebar",
        compact ? "w-[calc(100vw-84px)] max-w-[300px] px-4" : "w-[289px] pl-[18px] pr-[14px]",
      )}
    >
      <button
        type="button"
        onClick={startNewChat}
        className="mt-[30px] flex h-[33px] w-full items-center gap-[14px] rounded-[8px] bg-control pl-[15px] pr-3 text-left text-[16px] font-normal text-ink transition-colors hover:bg-control-hover"
      >
        <Plus className="h-[18px] w-[18px] shrink-0 text-ink-dim" aria-hidden />
        <span>New Chat</span>
      </button>

      <nav aria-label="Workspace shortcuts" className="mt-[9px] flex flex-col">
        {WORKSPACE_NAV.map((item) => (
          <SidebarLink
            key={`${item.label}-${item.href}`}
            item={item}
            active={isActive(pathname, item.activeMatch)}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="mt-[33px] flex items-center justify-between pl-[11px] pr-[10px]">
        <span className="sidebar-chats-heading text-[16px] font-normal">Chats</span>
        <button
          type="button"
          onClick={toggleSearch}
          aria-label={searchOpen ? "Close chat search" : "Search chats"}
          aria-expanded={searchOpen}
          title={searchOpen ? "Close chat search" : "Search chats"}
          className="flex h-7 w-7 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
        >
          {searchOpen ? (
            <X className="h-[16px] w-[16px]" aria-hidden />
          ) : (
            <Search className="h-[17px] w-[17px]" aria-hidden />
          )}
        </button>
      </div>

      {searchOpen ? (
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search chats"
          aria-label="Search chats"
          className="mt-2 h-8 w-full rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60"
        />
      ) : null}

      {chats.length === 0 ? (
        <p className="mt-6 pl-[9px] text-[14.5px] text-ink-faint">No chats yet</p>
      ) : filteredChats.length === 0 ? (
        <p className="mt-6 pl-[9px] text-[14.5px] text-ink-faint">
          No chats match “{query.trim()}”.
        </p>
      ) : (
        <ul className="mt-[16px] flex flex-col gap-0.5">
          {filteredChats.map((chat) => (
            <ChatListItem
              key={chat.id}
              chat={chat}
              active={chat.id === activeChatId}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      )}

      <div className="mt-auto pb-[16px]">
        <SidebarLink
          item={CONNECTORS_NAV}
          active={isActive(pathname, CONNECTORS_NAV.activeMatch)}
          onNavigate={onNavigate}
          inset
        />
      </div>
    </aside>
  );
}

export default WorkspaceSidebar;
