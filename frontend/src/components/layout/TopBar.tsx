"use client";

import { Bell, LogOut, Menu, Monitor, Settings, Upload, User, Video } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Dropdown } from "@/components/common/Dropdown";
import { Modal } from "@/components/common/Modal";
import { SearchInput } from "@/components/common/SearchInput";
import { useToast } from "@/components/common/Toast";
import { CURRENT_USER, PRIMARY_NAV, SECONDARY_NAV } from "@/lib/constants";
import { cn } from "@/lib/cn";

export interface TopBarProps {
  /** Opens the mobile navigation drawer. */
  onOpenNav: () => void;
}

const CAPTURE_SOURCES = [
  { id: "upload", label: "Upload a transcript", hint: "TXT, VTT or JSON with a preview", icon: Upload, available: true },
  { id: "zoom", label: "Zoom meeting", hint: "Meeting-bot capture is not in this build", icon: Video, available: false },
  { id: "meet", label: "Google Meet", hint: "Calendar connection is not in this build", icon: Monitor, available: false },
];

/** Top navigation: search, meeting capture, notifications and profile. */
export function TopBar({ onOpenNav }: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [captureOpen, setCaptureOpen] = useState(false);

  const current =
    [...PRIMARY_NAV, ...SECONDARY_NAV].find((item) => item.href === pathname) ?? PRIMARY_NAV[0];

  const handleSearch = (value: string) => {
    const query = value.trim();
    if (!query) return;
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  // ⌘K / Ctrl+K focuses the global search field.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("global-search")?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface/80 px-3 sm:px-4">
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open navigation"
        className="rounded-md p-2 text-ink-dim transition-colors hover:bg-white/[0.05] hover:text-ink lg:hidden"
      >
        <Menu className="h-4 w-4" aria-hidden />
      </button>

      <h1 className="hidden shrink-0 text-sm font-semibold text-ink lg:block">{current.label}</h1>

      <form
        className="min-w-0 flex-1 sm:max-w-md"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("q");
          handleSearch(typeof value === "string" ? value : "");
        }}
      >
        <SearchInput
          name="q"
          id="global-search"
          placeholder="Search meetings, transcripts, people…"
          showShortcut
          aria-label="Search"
        />
      </form>

      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        <Button
          variant="primary"
          icon={<Video className="h-4 w-4" aria-hidden />}
          onClick={() => setCaptureOpen(true)}
          aria-label="Capture a meeting"
        >
          <span className="hidden sm:inline">Capture</span>
        </Button>

        <Dropdown
          align="end"
          width={264}
          trigger={({ ref, onClick, "aria-expanded": expanded, "aria-controls": controls }) => (
            <button
              ref={ref}
              type="button"
              onClick={onClick}
              aria-expanded={expanded}
              aria-controls={controls}
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink-dim transition-colors hover:bg-white/[0.05] hover:text-ink"
            >
              <Bell className="h-4 w-4" aria-hidden />
              <span
                className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent"
                aria-hidden
              />
            </button>
          )}
          items={[{ id: "empty", label: "No notifications yet", disabled: true }]}
        />

        <Dropdown
          align="end"
          width={232}
          trigger={({ ref, onClick, "aria-expanded": expanded, "aria-controls": controls }) => (
            <button
              ref={ref}
              type="button"
              onClick={onClick}
              aria-expanded={expanded}
              aria-controls={controls}
              aria-label="Open profile menu"
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/[0.05]"
            >
              <Avatar name={CURRENT_USER.name} />
            </button>
          )}
          items={[
            {
              id: "profile",
              label: "Profile",
              icon: User,
              onSelect: () =>
                toast.info("Single-user demo", "Authentication and profiles are outside this build's scope."),
            },
            {
              id: "settings",
              label: "Settings",
              icon: Settings,
              onSelect: () => router.push("/settings"),
            },
            {
              id: "signout",
              label: "Sign out",
              icon: LogOut,
              danger: true,
              separatorBefore: true,
              onSelect: () =>
                toast.info("Single-user demo", "Signing out needs authentication, which is not implemented."),
            },
          ]}
          footer={
            <div className="flex items-center gap-2.5 px-2.5 py-2">
              <Avatar name={CURRENT_USER.name} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-ink">{CURRENT_USER.name}</p>
                <p className="truncate text-[12px] text-ink-faint">{CURRENT_USER.email}</p>
              </div>
            </div>
          }
        />
      </div>

      <Modal
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        title="Capture a meeting"
        description="Bring in an existing transcript now. Live meeting-bot capture and calendar connections are not part of this build."
        footer={
          <Button variant="ghost" onClick={() => setCaptureOpen(false)}>
            Cancel
          </Button>
        }
      >
        <ul className="flex flex-col gap-2">
          {CAPTURE_SOURCES.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setCaptureOpen(false);
                  if (item.id === "upload") {
                    router.push("/meetings?import=1");
                    return;
                  }
                  toast.info("Not available", `${item.label} capture is not connected in this build.`);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-3.5 py-3 text-left",
                  "transition-colors hover:border-line-strong hover:bg-elevated",
                )}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-elevated text-accent-ink">
                  <item.icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-ink">
                    {item.label}
                  </span>
                  <span className="block truncate text-[12.5px] text-ink-faint">{item.hint}</span>
                </span>
                <Badge tone={item.available ? "accent" : "neutral"}>
                  {item.available ? "Available" : "Coming soon"}
                </Badge>
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </header>
  );
}

export default TopBar;
