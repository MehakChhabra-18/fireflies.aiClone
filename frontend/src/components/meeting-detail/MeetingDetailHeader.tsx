"use client";

import { ArrowLeft, CalendarDays, Clock, Download, ExternalLink, FileCode2, FileDown, FileText, MoreHorizontal, NotebookPen, NotebookTabs, Pencil, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/common/Avatar";
import { Button } from "@/components/common/Button";
import { Dropdown, DropdownCaret } from "@/components/common/Dropdown";
import { MeetingStatusBadge } from "@/components/meetings/MeetingStatusBadge";
import { formatDuration, formatMeetingDate } from "@/lib/format";
import type { Meeting } from "@/types/meeting";
import type { ExportKind } from "@/types/search";

const VISIBLE_PARTICIPANTS = 5;

export interface MeetingDetailHeaderProps {
  meeting: Meeting;
  onEdit: () => void;
  onDelete: () => void;
  onExport: (kind: ExportKind) => void;
  onAddToNotebook: () => void;
  onAskFred: () => void;
  onOpenNotes: () => void;
  canExportTranscript: boolean;
  canExportVtt: boolean;
  canExportSummary: boolean;
}

/** Title, schedule, participants and the meeting-level actions. */
export function MeetingDetailHeader({
  meeting,
  onEdit,
  onDelete,
  onExport,
  onAddToNotebook,
  onAskFred,
  onOpenNotes,
  canExportTranscript,
  canExportVtt,
  canExportSummary,
}: MeetingDetailHeaderProps) {
  const visible = meeting.participants.slice(0, VISIBLE_PARTICIPANTS);
  const hiddenCount = meeting.participants.length - visible.length;
  const isAmiDemo =
    meeting.title.startsWith("AMI ") &&
    (meeting.description ?? "").includes("AMI Meeting Corpus");

  return (
    <header>
      <Link
        href="/meetings"
        className="inline-flex items-center gap-1.5 text-[13px] text-ink-faint transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Meetings
      </Link>

      <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {meeting.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-ink-faint">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              {formatMeetingDate(meeting.startsAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              {formatDuration(meeting.durationMinutes)}
            </span>
            <MeetingStatusBadge status={meeting.status} />
            {isAmiDemo ? (
              <a
                href="https://groups.inf.ed.ac.uk/ami/corpus/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-ink transition-colors hover:border-accent/60"
                title="Real AMI corpus audio, CC BY 4.0. Transcript is automatic model output, not manually verified."
              >
                <ExternalLink className="h-3 w-3" aria-hidden />
                AMI demo · CC BY 4.0 · automatic transcript
              </a>
            ) : null}
          </div>

          {visible.length > 0 ? (
            <ul className="mt-3 flex flex-wrap items-center gap-2" aria-label="Participants">
              {visible.map((person) => (
                <li
                  key={person.id}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-0.5 pl-0.5 pr-2.5"
                >
                  <Avatar name={person.name} size="sm" />
                  <span className="text-[12.5px] text-ink-dim">{person.name}</span>
                  {person.role ? (
                    <span className="text-[11px] capitalize text-ink-faint">{person.role}</span>
                  ) : null}
                </li>
              ))}
              {hiddenCount > 0 ? (
                <li className="text-[12px] text-ink-faint">+{hiddenCount} more</li>
              ) : null}
            </ul>
          ) : null}

          {meeting.description ? (
            <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-ink-dim">
              {meeting.description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
          <Button
            variant="primary"
            size="sm"
            icon={<Sparkles className="h-3.5 w-3.5" aria-hidden />}
            onClick={onAskFred}
          >
            Ask Fred
          </Button>
          <Dropdown
            align="end"
            width={250}
            items={[
              {
                id: "pdf",
                label: "PDF meeting packet",
                icon: FileDown,
                onSelect: () => onExport("meeting-pdf"),
              },
              {
                id: "txt",
                label: "Transcript (.txt)",
                icon: FileText,
                disabled: !canExportTranscript,
                separatorBefore: true,
                onSelect: () => onExport("transcript-txt"),
              },
              {
                id: "vtt",
                label: "Transcript (.vtt)",
                icon: FileCode2,
                disabled: !canExportVtt,
                onSelect: () => onExport("transcript-vtt"),
              },
              {
                id: "md",
                label: "Summary (.md)",
                icon: Download,
                disabled: !canExportSummary,
                separatorBefore: true,
                onSelect: () => onExport("summary-md"),
              },
            ]}
            trigger={(props) => (
              <button
                ref={props.ref}
                type="button"
                onClick={props.onClick}
                aria-expanded={props["aria-expanded"]}
                aria-haspopup={props["aria-haspopup"]}
                aria-controls={props["aria-controls"]}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-elevated px-3 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-overlay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
              >
                <Download className="h-3.5 w-3.5" aria-hidden />
                Export
                <DropdownCaret open={props.open} />
              </button>
            )}
          />
          <Dropdown
            align="end"
            width={230}
            items={[
              {
                id: "notes",
                label: "Related notes",
                icon: NotebookTabs,
                onSelect: onOpenNotes,
              },
              {
                id: "add-note",
                label: "Add to Notebook",
                icon: NotebookPen,
                onSelect: onAddToNotebook,
              },
              {
                id: "edit",
                label: "Edit details",
                icon: Pencil,
                separatorBefore: true,
                onSelect: onEdit,
              },
              {
                id: "delete",
                label: "Delete meeting",
                icon: Trash2,
                danger: true,
                separatorBefore: true,
                onSelect: onDelete,
              },
            ]}
            trigger={(props) => (
              <button
                ref={props.ref}
                type="button"
                onClick={props.onClick}
                aria-expanded={props["aria-expanded"]}
                aria-haspopup={props["aria-haspopup"]}
                aria-controls={props["aria-controls"]}
                aria-label="More meeting actions"
                title="More meeting actions"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-elevated text-ink transition-colors hover:border-line-strong hover:bg-overlay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden />
              </button>
            )}
          />
        </div>
      </div>
    </header>
  );
}

export default MeetingDetailHeader;
