"use client";

import {
  ArrowUp,
  FileText,
  Layers,
  MessageSquare,
  Mic,
  Plus,
  Scale,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useAskFred } from "@/hooks/useAskFred";
import { useToast } from "@/components/common/Toast";
import { ImportTranscriptModal } from "@/components/import/ImportTranscriptModal";
import { FredBotsIcon } from "@/components/sidebar/BrandIcons";
import { CURRENT_USER } from "@/lib/constants";
import { cn } from "@/lib/cn";

const SUGGESTIONS = [
  { id: "summary", label: "Summarize my uploaded recordings", icon: FileText },
  { id: "ideas", label: "Key ideas", icon: Sparkles },
  { id: "decisions", label: "Key decisions", icon: Scale },
];

function UploadSkeleton() {
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden>
      <div className="flex h-[46px] w-full max-w-[336px] items-center gap-3 rounded-[8px] border border-line bg-elevated px-3">
        <span className="flex h-5 w-5 items-center justify-center rounded-[4px] bg-control text-[9px] font-semibold text-ink-faint">
          K
        </span>
        <span className="app-skeleton h-2 w-24 rounded" />
      </div>
      <div className="flex h-[46px] w-full max-w-[416px] items-center gap-3 rounded-[8px] border border-line bg-elevated px-3">
        <span className="flex h-5 w-5 items-center justify-center rounded-[4px] bg-control text-[9px] font-semibold text-ink-faint">
          A
        </span>
        <span className="app-skeleton h-2 w-24 rounded" />
      </div>
      <div className="flex h-[46px] w-full max-w-[336px] items-center gap-3 rounded-[8px] border border-line bg-elevated px-3">
        <span className="flex h-5 w-5 items-center justify-center rounded-[4px] bg-control text-[9px] font-semibold text-ink-faint">
          R
        </span>
        <span className="app-skeleton h-2 w-24 rounded" />
      </div>
    </div>
  );
}

function UploadsAskFredPanel() {
  const router = useRouter();
  const toast = useToast();
  const conversation = useAskFred();
  const [draft, setDraft] = useState("");

  const ask = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || conversation.pending) return;
    setDraft("");
    await conversation.ask(trimmed, null);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void ask(draft);
  };

  return (
    <aside className="hidden h-full w-[440px] shrink-0 flex-col border-l border-line bg-surface xl:flex 2xl:w-[560px]">
      <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-line px-5">
        <div className="flex items-center gap-2.5">
          <FredBotsIcon className="h-6 w-6" />
          <span className="text-[14px] font-medium text-ink">Ask Fred</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              conversation.clear();
              setDraft("");
            }}
            aria-label="New Ask Fred conversation"
            title="New conversation"
            className="flex h-9 w-9 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
          >
            <MessageSquare className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => router.push("/askfred")}
            aria-label="Open full AskFred"
            title="Open full AskFred"
            className="flex h-9 w-9 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-8">
        {conversation.messages.length === 0 ? (
          <>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">
              <Sparkles className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <h2 className="mt-5 text-[22px] font-semibold tracking-tight text-ink">
              Hi {CURRENT_USER.name.toUpperCase()}!
            </h2>
            <p className="mt-1 text-[18px] font-semibold text-ink">
              Get answers from your uploads
            </p>

            <div className="mt-8 flex flex-col items-start gap-2">
              {SUGGESTIONS.map((suggestion) => {
                const Icon = suggestion.icon;
                return (
                  <button
                    key={suggestion.id}
                    type="button"
                    onClick={() => void ask(suggestion.label)}
                    disabled={conversation.pending}
                    className="flex h-12 items-center gap-2.5 rounded-lg bg-elevated px-4 text-[14.5px] font-medium text-ink transition-colors hover:bg-control disabled:opacity-60"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-base text-ink-dim">
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                    </span>
                    {suggestion.label}
                  </button>
                );
              })}
            </div>

            {conversation.error ? (
              <p role="alert" className="mt-5 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
                {conversation.error}
              </p>
            ) : null}
          </>
        ) : (
          <div className="space-y-4">
            {conversation.messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "rounded-xl px-4 py-3 text-[13px] leading-relaxed",
                  message.role === "user"
                    ? "ml-8 bg-accent-soft text-ink"
                    : "mr-4 border border-line bg-elevated text-ink-dim",
                )}
              >
                <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-ink-faint">
                  {message.role === "user" ? "You" : "Fred"}
                </p>
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            ))}
            {conversation.pending ? (
              <p className="text-[12px] text-ink-faint">Fred is thinking…</p>
            ) : null}
            {conversation.error ? (
              <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
                {conversation.error}
              </p>
            ) : null}
          </div>
        )}
      </div>

      <form onSubmit={submit} className="shrink-0 p-5 pt-0">
        <div className="rounded-xl border border-line bg-elevated px-4 py-3">
          <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-dim">
            <span className="text-ink-faint">#</span> Uploads
          </p>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask anything. Type / to run AI skills."
            aria-label="Ask Fred about uploads"
            className="mt-3 w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-faint"
          />
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-3 text-ink-faint">
              <button
                type="button"
                onClick={() => toast.info("Attach files", "Attach a recording from the upload panel.")}
                aria-label="Attach file"
                className="transition-colors hover:text-ink"
              >
                <Plus className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => toast.info("AI skills", "Type / to choose an AI skill.")}
                aria-label="AI skills"
                className="transition-colors hover:text-ink"
              >
                <Layers className="h-[19px] w-[19px]" strokeWidth={1.8} aria-hidden />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => toast.info("Microphone", "Live microphone capture is not connected here.")}
                aria-label="Use microphone"
                className="text-ink-faint transition-colors hover:text-ink"
              >
                <Mic className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
              </button>
              <button
                type="submit"
                disabled={!draft.trim() || conversation.pending}
                aria-label="Send question"
                className="flex h-8 w-8 items-center justify-center rounded-[7px] bg-[linear-gradient(145deg,#7c3aed,#5b21b6)] text-white transition-colors hover:bg-[#6d28d9] disabled:opacity-60"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        </div>
      </form>
    </aside>
  );
}

export function UploadsPage() {
  const [uploadOpen, setUploadOpen] = useState(false);

  return (
    <div className="flex h-[calc(100dvh-72px)] w-full">
      <section className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
          <UploadSkeleton />

          <h1 className="mt-14 text-center text-[18px] font-semibold text-ink">
            Upload audio or video recordings
          </h1>
          <p className="mt-2 max-w-[610px] text-center text-[14px] leading-relaxed text-ink-faint">
            Up to 100 MB for video and 500 MB for audio. Supports MP3, MPGA, M4A, WAV, OGG, OGA,
            OPUS, WEBA, AAC, FLAC, WMA, AMR, AIFF, AIF, CAF, MP4, M4V, MOV, WEBM, MKV, AVI, WMV,
            3GP, MPEG, MPG.
          </p>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="mt-8 flex h-[42px] w-full max-w-[600px] items-center justify-center gap-2 rounded-[7px] bg-[linear-gradient(145deg,#7c3aed,#6d28d9)] text-[14px] font-medium text-white transition-colors hover:bg-[#6d28d9]"
          >
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden />
            Upload Meeting
          </button>
        </div>
      </section>

      <UploadsAskFredPanel />

      <ImportTranscriptModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}

export default UploadsPage;
