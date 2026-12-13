"use client";

import { CalendarDays, ChevronDown, FileText, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { QuickAskBar } from "@/components/assistant/QuickAskBar";
import { Button } from "@/components/common/Button";
import { Dropdown } from "@/components/common/Dropdown";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { DailyBriefIcon, GmailIcon, SlackIcon } from "@/components/sidebar/BrandIcons";
import { localDateKey, readDailyBrief, writeDailyBrief } from "@/lib/dailyBriefs";

function dayLabel(offset: number): string {
  if (offset === 0) return "Today";
  if (offset === 1) return "Yesterday";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(
    new Date(Date.now() - offset * 86_400_000),
  );
}

export function DailyBriefPage() {
  const router = useRouter();
  const toast = useToast();
  const [dayOffset, setDayOffset] = useState(0);
  const [brief, setBrief] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const date = new Date();
  date.setDate(date.getDate() - dayOffset);
  const dateKey = localDateKey(date);

  useEffect(() => {
    const timer = window.setTimeout(() => setBrief(readDailyBrief(dateKey)), 0);
    return () => window.clearTimeout(timer);
  }, [dateKey]);

  const openEditor = () => {
    setDraft(brief);
    setEditorOpen(true);
  };

  const saveBrief = () => {
    writeDailyBrief(dateKey, draft);
    setBrief(draft.trim());
    setEditorOpen(false);
    toast.success("Daily brief saved", dayLabel(dayOffset));
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-6xl flex-col px-4 py-8 sm:px-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] bg-[linear-gradient(145deg,#7c3aed,#2f236b)] text-white shadow-[0_10px_30px_rgba(124,58,237,0.18)]">
            <DailyBriefIcon className="h-7 w-7" />
          </span>
          <div>
            <h1 className="text-[24px] font-semibold tracking-tight text-ink">Daily Brief</h1>
            <Dropdown
              align="start"
              width={160}
              items={[
                { id: "today", label: "Today", onSelect: () => setDayOffset(0) },
                { id: "yesterday", label: "Yesterday", onSelect: () => setDayOffset(1) },
              ]}
              trigger={({ ref, onClick, "aria-expanded": expanded, "aria-controls": controls }) => (
                <button
                  ref={ref}
                  type="button"
                  onClick={onClick}
                  aria-expanded={expanded}
                  aria-controls={controls}
                  className="mt-0.5 flex h-7 items-center gap-1.5 rounded-md px-1 text-[15px] text-ink-faint transition-colors hover:text-ink"
                >
                  {dayLabel(dayOffset)}
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={openEditor}
          aria-label="Edit daily brief"
          title="Edit daily brief"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-elevated text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
        >
          <Pencil className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center py-10">
        {brief ? (
          <article className="w-full max-w-2xl rounded-xl border border-line bg-elevated p-6">
            <p className="mb-3 flex items-center gap-2 text-[12px] font-medium uppercase tracking-wider text-ink-faint">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              {dayLabel(dayOffset)}
            </p>
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{brief}</p>
          </article>
        ) : (
          <div className="flex max-w-xl flex-col items-center text-center">
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-[10px] bg-[linear-gradient(145deg,#3b2a86,#20154d)] text-accent-ink">
              <FileText className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="mt-7 text-[24px] font-semibold tracking-tight text-ink">
              No daily brief yet
            </h2>
            <p className="mt-2 text-[15px] text-ink-dim">
              Connect Slack and email for context beyond meetings
            </p>

            <Button
              variant="primary"
              className="mt-6"
              onClick={openEditor}
              icon={<Pencil className="h-3.5 w-3.5" aria-hidden />}
            >
              Write a brief
            </Button>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => router.push("/integrations")}
                className="flex h-12 items-center gap-2.5 rounded-lg border border-line bg-elevated px-4 text-[14px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-control"
              >
                <SlackIcon className="h-5 w-5" />
                Connect Slack
              </button>
              <button
                type="button"
                onClick={() => router.push("/integrations")}
                className="flex h-12 items-center gap-2.5 rounded-lg border border-line bg-elevated px-4 text-[14px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-control"
              >
                <GmailIcon className="h-5 w-5" />
                Connect Gmail
              </button>
            </div>
          </div>
        )}
      </div>

      <QuickAskBar
        placeholder="Ask about this brief"
        className="mx-auto mt-auto max-w-[900px] pb-1"
      />

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title="Daily brief"
        description={`Write your brief for ${dayLabel(dayOffset).toLowerCase()}. It is saved in this browser.`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveBrief}>
              Save brief
            </Button>
          </>
        }
      >
        <label htmlFor="daily-brief-editor" className="sr-only">
          Daily brief content
        </label>
        <textarea
          id="daily-brief-editor"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={10}
          autoFocus
          placeholder="What should Fred keep in mind today?"
          className="w-full resize-y rounded-lg border border-line bg-surface px-3 py-2.5 text-[13.5px] leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60"
        />
      </Modal>
    </div>
  );
}

export default DailyBriefPage;
