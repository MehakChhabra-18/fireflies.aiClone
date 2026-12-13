"use client";

import { Hash, Lock, PanelTop, Plus, Search, Upload, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { addChannel, readChannels, type NotebookChannel } from "@/lib/channels";
import { cn } from "@/lib/cn";

const SIDE_NAV = [
  { label: "My Meetings", href: "/meetings?channel=my", icon: Hash },
  { label: "All Meetings", href: "/meetings?channel=all", icon: Users },
  { label: "Voice Agent Meetings", href: "/meetings?channel=voice", icon: PanelTop },
] as const;

function ChannelLink({
  href,
  icon: Icon,
  label,
  active = false,
  badge,
  onNavigate,
}: {
  href: string;
  icon: typeof Hash;
  label: string;
  active?: boolean;
  badge?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-[46px] items-center gap-4 rounded-[8px] px-3 text-[15px] font-medium transition-colors",
        active
          ? "bg-[linear-gradient(90deg,rgba(124,58,237,0.28),rgba(124,58,237,0.08))] text-ink"
          : "text-ink/90 hover:bg-elevated hover:text-ink",
      )}
    >
      <Icon
        className={cn("h-[18px] w-[18px] shrink-0", active ? "text-accent-ink" : "text-ink-dim")}
        strokeWidth={1.8}
        aria-hidden
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge ? (
        <span className="rounded-[4px] bg-success/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-success">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}

export type ChannelKey = "my" | "all" | "voice" | "uploads";

export function NotebookChannelsSidebar({
  onNavigate,
  compact = false,
  activeChannel,
}: {
  onNavigate?: () => void;
  compact?: boolean;
  activeChannel?: ChannelKey;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active =
    activeChannel ?? (pathname.startsWith("/notebook/uploads") ? "uploads" : "my");
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [channels, setChannels] = useState<NotebookChannel[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [createDismissed, setCreateDismissed] = useState(false);
  const [name, setName] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  const createRequested =
    searchParams.get("createChannel") === "1" && !createDismissed;
  const showCreateModal = modalOpen || createRequested;
  const openCreateModal = () => {
    setCreateDismissed(false);
    setModalOpen(true);
  };
  const closeCreateModal = () => {
    setModalOpen(false);
    setCreateDismissed(true);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setChannels(readChannels()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return channels;
    return channels.filter((channel) => channel.name.toLowerCase().includes(needle));
  }, [channels, query]);

  const create = (event: FormEvent) => {
    event.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    if (channels.some((channel) => channel.name.toLowerCase() === clean.toLowerCase())) {
      toast.info("Channel already exists", clean);
      return;
    }
    const created = addChannel(clean, isPrivate);
    if (!created) return;
    setChannels(readChannels());
    setName("");
    setIsPrivate(false);
    closeCreateModal();
    toast.success("Channel created", created.name);
  };

  return (
    <aside
      aria-label="Channels"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-line/70 bg-surface",
        compact ? "w-[300px] px-4" : "w-[332px] px-6",
      )}
    >
      <label htmlFor="channel-search" className="sr-only">
        Search channels
      </label>
      <div className="mt-4 flex h-10 items-center gap-2.5 rounded-[8px] border border-line bg-elevated px-3 transition-colors focus-within:border-accent/60">
        <Search className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
        <input
          id="channel-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search channels"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-faint"
        />
      </div>

      <nav aria-label="Channels navigation" className="mt-4 flex flex-col">
        {SIDE_NAV.map((item) => (
          <ChannelLink
            key={item.label}
            href={item.href}
            icon={item.icon}
            label={item.label}
            active={item.label === "My Meetings" ? active === "my" : item.label === "All Meetings" ? active === "all" : active === "voice"}
            onNavigate={onNavigate}
          />
        ))}
        <ChannelLink
          href="/notebook/uploads"
          icon={Upload}
          label="Uploads"
          badge="New"
          active={active === "uploads"}
          onNavigate={onNavigate}
        />
      </nav>

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto border-t border-line/70 pt-5">
        <p className="px-3 text-[14.5px] font-medium text-ink-dim">All channels</p>

        {channels.length === 0 ? (
          <div className="mt-5 flex flex-col items-center px-5 text-center">
            <Hash className="h-6 w-6 text-ink-faint" strokeWidth={1.7} aria-hidden />
            <p className="mt-3 max-w-[190px] text-[14px] leading-relaxed text-ink-faint">
              Create channels to organize your conversations
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 flex h-9 items-center gap-1.5 rounded-md border border-line bg-elevated px-3 text-[12.5px] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              Channel
            </button>
          </div>
        ) : (
          <div className="mt-2">
            <ul className="flex flex-col gap-0.5">
              {filtered.map((channel) => (
                <li key={channel.id}>
                  <Link
                    href={`/notebook/uploads?channel=${encodeURIComponent(channel.id)}`}
                    onClick={onNavigate}
                    className="flex h-9 items-center gap-2.5 rounded-md px-3 text-[13.5px] text-ink-dim transition-colors hover:bg-elevated hover:text-ink"
                  >
                    {channel.private ? (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
                    ) : (
                      <Hash className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
                    )}
                    <span className="truncate">{channel.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {filtered.length === 0 ? (
              <p className="px-3 py-3 text-[12.5px] text-ink-faint">No channels match.</p>
            ) : null}
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-2 flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              New channel
            </button>
          </div>
        )}
      </div>

      <Modal
        open={showCreateModal}
        onClose={closeCreateModal}
        title="Create Channel"
        description="Channels keep conversations and uploads organized."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={closeCreateModal}
              className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-channel-form"
              className="inline-flex h-9 items-center rounded-lg bg-accent px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-strong"
            >
              Create
            </button>
          </>
        }
      >
        <form id="create-channel-form" onSubmit={create}>
          <label htmlFor="channel-name" className="block text-[12px] font-medium text-ink-dim">
            Channel name
          </label>
          <input
            id="channel-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoFocus
            maxLength={40}
            placeholder="e.g. marketing-team"
            className="mt-1.5 h-9 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60"
          />
          <div className="mt-4 flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-ink">Make Private</span>
            <button
              type="button"
              role="switch"
              aria-checked={isPrivate}
              onClick={() => setIsPrivate((value) => !value)}
              className={cn(
                "relative h-6 w-10 rounded-full transition-colors",
                isPrivate ? "bg-accent" : "bg-line-strong",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-[left]",
                  isPrivate ? "left-[18px]" : "left-0.5",
                )}
              />
            </button>
          </div>
        </form>
      </Modal>
    </aside>
  );
}

export default NotebookChannelsSidebar;
