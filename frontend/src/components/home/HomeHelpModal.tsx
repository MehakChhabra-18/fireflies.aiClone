"use client";

import Link from "next/link";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";

const SHORTCUTS = [
  { keys: "Ctrl / ⌘ + K", label: "Search meetings, transcripts and people" },
  { keys: "Enter", label: "Send the Home question to Fred" },
  { keys: "Shift + Enter", label: "Add a new line in the composer" },
];

export interface HomeHelpModalProps {
  open: boolean;
  onClose: () => void;
  onGetStarted: () => void;
}

/** Help popover with real shortcuts and links instead of a dead help button. */
export function HomeHelpModal({ open, onClose, onGetStarted }: HomeHelpModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Help"
      description="Shortcuts and quick links for this local workspace."
      size="sm"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <ul className="space-y-2">
        {SHORTCUTS.map((item) => (
          <li
            key={item.keys}
            className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2.5"
          >
            <span className="text-[12.5px] text-ink-dim">{item.label}</span>
            <kbd className="shrink-0 rounded border border-line bg-elevated px-1.5 py-0.5 font-sans text-[11px] text-ink-faint">
              {item.keys}
            </kbd>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/search"
          onClick={onClose}
          className="flex h-8 items-center rounded-lg border border-line bg-elevated px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong"
        >
          Search meetings
        </Link>
        <Link
          href="/meetings"
          onClick={onClose}
          className="flex h-8 items-center rounded-lg border border-line bg-elevated px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong"
        >
          Recent meetings
        </Link>
        <Link
          href="/settings"
          onClick={onClose}
          className="flex h-8 items-center rounded-lg border border-line bg-elevated px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong"
        >
          Settings
        </Link>
      </div>

      <button
        type="button"
        onClick={() => {
          onClose();
          onGetStarted();
        }}
        className="mt-4 text-[12.5px] font-medium text-accent-ink transition-colors hover:text-ink"
      >
        Open the get started checklist →
      </button>
    </Modal>
  );
}

export default HomeHelpModal;
