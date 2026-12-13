"use client";

import { Bell, ChevronDown, Menu, Monitor, Search, Settings, Upload, User, Video } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Avatar } from "@/components/common/Avatar";
import { Dropdown } from "@/components/common/Dropdown";
import { Modal } from "@/components/common/Modal";
import { SearchInput } from "@/components/common/SearchInput";
import { useToast } from "@/components/common/Toast";
import { CURRENT_USER } from "@/lib/constants";
import { cn } from "@/lib/cn";

export interface TopBarProps {
  /** Opens the mobile navigation drawer. */
  onOpenNav: () => void;
}

/** Static plan allowance shown in the top-right chrome. */
const FREE_MEETINGS = 2;

/** Top bar: search, plan, upgrade, notifications and capture. */
export function TopBar({ onOpenNav }: TopBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const isHome = pathname === "/home";
  const pageTitle =
    {
      "/meetings": "Meetings",
      "/notebook/uploads": "Uploads",
      "/ai-skills": "AI Skills",
      "/voice-agents": "Voice Agents",
      "/downloads": "Downloads",
    }[pathname] ?? null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const submitSearch = () => {
    const query = searchValue.trim();
    if (!query) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <header
      className={cn(
        "relative z-20 flex h-[72px] shrink-0 items-center",
        pageTitle ? "pl-2 pr-4 sm:pr-6" : "px-4 sm:px-6",
      )}
    >
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open navigation"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-dim transition-colors hover:bg-elevated hover:text-ink min-[900px]:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>

      {pageTitle ? <span className="text-[15px] font-medium text-ink">{pageTitle}</span> : null}

      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4 xl:gap-5">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
          title="Search (Ctrl+K)"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-dim transition-colors hover:bg-elevated hover:text-ink"
        >
          <Search className="h-5 w-5" aria-hidden />
        </button>

        <button
          type="button"
          onClick={() =>
            toast.info("Free plan", `${FREE_MEETINGS} free meeting captures remain on this demo plan.`)
          }
          title={`${FREE_MEETINGS} free meetings remaining`}
          className="hidden h-10 items-center gap-2.5 rounded-lg px-1 text-left transition-colors hover:bg-elevated xl:flex"
        >
          <span className="flex h-7 min-w-7 items-center justify-center rounded-[6px] bg-[#10281c] px-1.5 text-[13.5px] font-medium text-[#76e3a7]">
            {FREE_MEETINGS}
          </span>
          <span className="text-[15px] font-medium text-ink-dim">Free meetings</span>
        </button>

        <button
          type="button"
          onClick={() =>
            toast.info("Upgrade", "Plan upgrades are not available in this local demo.")
          }
          className="hidden h-[44px] items-center rounded-md border border-[#2e6a4f] bg-[#0f1914] px-4 text-[15px] font-medium text-[#76e3a7] transition-colors hover:border-[#3b8a66] hover:bg-[#132219] md:flex"
        >
          Upgrade
        </button>

        <span className="hidden h-6 w-px bg-line xl:block" aria-hidden />

        <Dropdown
          align="end"
          width={264}
          items={[{ id: "empty", label: "No notifications yet", disabled: true }]}
          footer={
            <p className="px-2.5 py-2 text-[11.5px] leading-relaxed text-ink-faint">
              Meeting recaps, task assignments and mentions will appear here.
            </p>
          }
          trigger={({ ref, onClick, "aria-expanded": expanded, "aria-controls": controls }) => (
            <button
              ref={ref}
              type="button"
              onClick={onClick}
              aria-expanded={expanded}
              aria-controls={controls}
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-ink-dim transition-colors hover:bg-elevated hover:text-ink"
            >
              <Bell className="h-[20px] w-[20px]" aria-hidden />
              <span
                className="absolute right-[7px] top-[7px] h-[7px] w-[7px] rounded-full bg-[#ef4444] ring-2 ring-base"
                aria-hidden
              />
            </button>
          )}
        />

        <Dropdown
          align="end"
          width={272}
          items={[
            {
              id: "upload",
              label: "Upload a transcript",
              icon: Upload,
              onSelect: () => router.push("/meetings?import=1"),
            },
            {
              id: "zoom",
              label: "Zoom meeting (coming soon)",
              icon: Video,
              disabled: true,
            },
            {
              id: "meet",
              label: "Google Meet (coming soon)",
              icon: Monitor,
              disabled: true,
            },
          ]}
          trigger={({
            ref,
            onClick,
            "aria-expanded": expanded,
            "aria-controls": controls,
            open,
          }) => (
            <button
              ref={ref}
              type="button"
              onClick={onClick}
              aria-expanded={expanded}
              aria-controls={controls}
              aria-label="Capture a meeting"
              className="flex h-[44px] min-w-[44px] items-center justify-center gap-2.5 rounded-lg bg-[#7c3aed] px-3 text-[15px] font-medium text-white transition-colors hover:bg-[#6d28d9] sm:min-w-[146px] sm:px-4"
            >
              <Video className="h-[18px] w-[18px]" aria-hidden />
              <span className="hidden sm:inline">Capture</span>
              <ChevronDown
                className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
                aria-hidden
              />
            </button>
          )}
        />

        {!isHome ? (
          <Dropdown
            align="end"
            width={236}
            items={[
              {
                id: "profile",
                label: "Profile",
                icon: User,
                onSelect: () => router.push("/settings#workspace"),
              },
              {
                id: "settings",
                label: "Settings",
                icon: Settings,
                onSelect: () => router.push("/settings"),
              },
            ]}
            footer={
              <div className="flex items-center gap-2.5 px-2.5 py-2">
                <Avatar name={CURRENT_USER.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium text-ink">
                    {CURRENT_USER.name}
                  </p>
                  <p className="truncate text-[11.5px] text-ink-faint">{CURRENT_USER.email}</p>
                </div>
              </div>
            }
            trigger={({ ref, onClick, "aria-expanded": expanded, "aria-controls": controls }) => (
              <button
                ref={ref}
                type="button"
                onClick={onClick}
                aria-expanded={expanded}
                aria-controls={controls}
                aria-label="Open profile menu"
                className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-elevated"
              >
                <Avatar name={CURRENT_USER.name} size="sm" />
              </button>
            )}
          />
        ) : null}
      </div>

      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search"
        description="Search meetings, transcripts, people, summaries and notes."
        size="md"
        footer={
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
          >
            Cancel
          </button>
        }
      >
        <SearchInput
          value={searchValue}
          onValueChange={setSearchValue}
          onSubmit={submitSearch}
          autoFocus
          showShortcut
          placeholder="Search meetings, transcripts, people…"
          aria-label="Search"
        />
      </Modal>
    </header>
  );
}

export default TopBar;
