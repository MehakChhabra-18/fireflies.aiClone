"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { AppRail } from "@/components/sidebar/AppRail";
import { WorkspaceSidebar } from "@/components/sidebar/WorkspaceSidebar";
import { BotsSidebar } from "@/components/bots/BotsSidebar";
import { NotebookChannelsSidebar } from "@/components/notebook/NotebookChannelsSidebar";
import { cn } from "@/lib/cn";

export interface SidebarProps {
  /** Mobile drawer visibility (desktop chrome is always visible). */
  open: boolean;
  onClose: () => void;
}

/** Product rail + workspace column on desktop; a drawer with both on mobile. */
export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hideWorkspace = pathname.startsWith("/scheduler") || pathname.startsWith("/ai-skills") || pathname.startsWith("/voice-agents");
  const notebookUploads = pathname.startsWith("/notebook/uploads");
  const meetingsChannels = pathname === "/meetings";
  const botsPage = pathname.startsWith("/bots");
  const channel = searchParams.get("channel");
  const activeChannel = notebookUploads
    ? "uploads"
    : channel === "all"
      ? "all"
      : channel === "voice"
        ? "voice"
        : "my";

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <>
      <div className="hidden h-full shrink-0 min-[900px]:flex" aria-label="Primary">
        <AppRail />
        {botsPage ? (
          <BotsSidebar />
        ) : notebookUploads || meetingsChannels ? (
          <NotebookChannelsSidebar activeChannel={activeChannel} />
        ) : hideWorkspace ? null : (
          <WorkspaceSidebar />
        )}
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-40 bg-black/65 min-[900px]:hidden"
          onClick={onClose}
          aria-hidden
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex max-w-[calc(100vw-16px)] transition-transform duration-200 ease-out min-[900px]:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Primary"
        aria-hidden={!open}
      >
        <AppRail onNavigate={onClose} />
        {botsPage ? (
          <BotsSidebar compact onNavigate={onClose} />
        ) : notebookUploads || meetingsChannels ? (
          <NotebookChannelsSidebar compact activeChannel={activeChannel} onNavigate={onClose} />
        ) : hideWorkspace ? null : (
          <WorkspaceSidebar compact onNavigate={onClose} />
        )}
      </aside>
    </>
  );
}

export default Sidebar;
