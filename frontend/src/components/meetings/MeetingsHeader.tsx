"use client";

import { Plus, Upload } from "lucide-react";

import { Button } from "@/components/common/Button";

export interface MeetingsHeaderProps {
  /** Rows currently on screen. */
  count: number;
  /** Total matches for the active query. */
  total: number;
  filtered: boolean;
  onCreate: () => void;
  onImport: () => void;
}

/** Page heading, result count and the create/import actions. */
export function MeetingsHeader({ count, total, filtered, onCreate, onImport }: MeetingsHeaderProps) {
  const label = filtered ? `${count} of ${total} meeting${total === 1 ? "" : "s"}` : `${total} meeting${total === 1 ? "" : "s"}`;

  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <h1 className="text-lg font-semibold tracking-tight text-ink">Meetings</h1>
          <span className="rounded-full border border-line bg-elevated px-2 py-0.5 text-[11px] font-medium text-ink-dim">
            {label}
          </span>
        </div>
        <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-ink-faint">
          Search, filter and manage every capture, upload and imported conversation in your
          workspace.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          icon={<Upload className="h-4 w-4" aria-hidden />}
          onClick={onImport}
        >
          Import
        </Button>
        <Button
          variant="primary"
          icon={<Plus className="h-4 w-4" aria-hidden />}
          onClick={onCreate}
        >
          New meeting
        </Button>
      </div>
    </header>
  );
}

export default MeetingsHeader;
