"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AssistantPill } from "@/components/assistant/AssistantPill";
import { useToast } from "@/components/common/Toast";
import { GmailIcon, OutlookIcon } from "@/components/sidebar/BrandIcons";

const DEFAULT_DRAFT =
  "Hi Max,\n\nWe've shared your feedback with the team and will follow up with the updated plan shortly.\n\nBest,\nJanice";

export function EmailAssistantPage() {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState(DEFAULT_DRAFT);

  const send = () => {
    if (!draft.trim()) return;
    toast.info(
      "Connect your inbox",
      "Gmail or Outlook must be connected before this reply can be sent.",
    );
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-4xl flex-col items-center px-4 py-8 text-center sm:px-6">
      <AssistantPill icon={GmailIcon} title="Email Assistant" brand />

      <div className="mt-10 w-full max-w-[390px] rounded-xl border border-line bg-elevated p-4 text-left">
        <div className="flex items-center gap-2 border-b border-line/70 pb-3">
          <GmailIcon className="h-5 w-5" />
          <span className="text-[12.5px] text-ink-dim">janice@acme.com</span>
        </div>

        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={6}
          aria-label="Email draft"
          className="mt-3 w-full resize-none bg-transparent text-[13px] leading-relaxed text-ink outline-none"
        />

        <button
          type="button"
          onClick={send}
          className="mt-2 rounded-lg bg-[#3b82f6] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#2563eb]"
        >
          Send
        </button>
      </div>

      <p className="mt-8 text-[13.5px] font-medium text-ink">Auto Draft</p>
      <h1 className="mt-7 max-w-lg text-[20px] font-semibold tracking-tight text-ink">
        Your inbox, sorted before your first coffee.
      </h1>
      <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-ink-dim">
        Email Assistant triages your emails, drafts replies, and suggests follow-ups. You review and
        send.
      </p>

      <button
        type="button"
        onClick={() => router.push("/integrations?connect=gmail")}
        className="mt-8 flex h-11 items-center gap-2 rounded-lg bg-[linear-gradient(145deg,#7c3aed,#6d28d9)] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#6d28d9]"
      >
        Connect Inbox
        <ArrowRight className="h-4 w-4" aria-hidden />
      </button>

      <p className="mt-5 flex items-center justify-center gap-2 text-[12px] text-ink-faint">
        Works with
        <GmailIcon className="h-4 w-4" />
        <OutlookIcon className="h-4 w-4" />
      </p>
    </div>
  );
}

export default EmailAssistantPage;
