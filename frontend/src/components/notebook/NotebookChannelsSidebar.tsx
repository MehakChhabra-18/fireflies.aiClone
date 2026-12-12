"use client";

import { Hash, PanelTop, Plus, Search, Upload, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { addChannel, readChannels, type NotebookChannel } from "@/lib/channels";
import { cn } from "@/lib/cn";

const SIDE_NAV = [
  { label: "My Meetings", href: "/meetings", icon: Hash },
  { label: "All Meetings", href: "/meetings", icon: Users },
  { label: "Voice Agent Meetings", href: "/meetings", icon: PanelTop },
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

export function NotebookChannelsSidebar({
  onNavigate,
  compact = false,
}: {
  onNavigate?: () => void;
  compact?: boolean;
}) {
  const pathname = usePathname();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [channels, setChannels] = useState<NotebookChannel[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");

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
    const created = addChannel(clean);
    if (!created) return;
    setChannels(readChannels());
    setName("");
    setModalOpen(false);
    toast.success("Channel created", created.name);
  };

  const uploadsActive = pathname.startsWith("/notebook/uploads");

  return (
    <aside
      aria-label="Notebook channels"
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

      <nav aria-label="Notebook navigation" className="mt-4 flex flex-col">
        {SIDE_NAV.map((item) => (
          <ChannelLink
            key={item.label}
            href={item.href}
            icon={item.icon}
            label={item.label}
            onNavigate={onNavigate}
          />
        ))}
        <ChannelLink
          href="/notebook/uploads"
          icon={Upload}
          label="Uploads"
          badge="New"
          active={uploadsActive}
          onNavigate={onNavigate}
        />
      </nav>

      <div className="mt-5 border-t border-line/70 pt-5">
        <p className="px-3 text-[14.5px] font-medium text-ink-dim">All channels</p>

        {channels.length === 0 ? (
          <div className="mt-5 flex flex-col items-center px-5 text-center">
            <Hash className="h-6 w-6 text-ink-faint" strokeWidth={1.7} aria-hidden />
            <p className="mt-3 max-w-[190px] text-[14px] leading-relaxed text-ink-faint">
              Create channels to organize your conversations
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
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
                    <Hash className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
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
              onClick={() => setModalOpen(true)}
              className="mt-2 flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              New channel
            </button>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create channel"
        description="Channels keep conversations and uploads organized."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-channel-form"
              className="inline-flex h-9 items-center rounded-lg bg-accent px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-strong"
            >
              Create channel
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
            placeholder="e.g. customer-interviews"
            className="mt-1.5 h-9 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60"
          />
        </form>
      </Modal>
    </aside>
  );
}

export default NotebookChannelsSidebar;
