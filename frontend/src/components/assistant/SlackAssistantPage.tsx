"use client";

import { ArrowRight, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AssistantPill } from "@/components/assistant/AssistantPill";
import { Avatar } from "@/components/common/Avatar";
import { useToast } from "@/components/common/Toast";
import { SlackIcon } from "@/components/sidebar/BrandIcons";
import { Logo } from "@/components/sidebar/Logo";

export function SlackAssistantPage() {
  const router = useRouter();
  const toast = useToast();
  const [command, setCommand] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!command.trim()) return;
    toast.info(
      "Connect Slack",
      "Install the FireFlies AI Clone Slack app to run commands in a workspace.",
    );
    setCommand("");
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-4xl flex-col items-center px-4 py-8 text-center sm:px-6">
      <AssistantPill icon={SlackIcon} title="Slack Assistant" brand />

      <div className="mt-10 w-full max-w-[390px] rounded-xl border border-line bg-elevated p-4 text-left">
        <div className="space-y-4">
          <div className="flex items-start gap-2.5">
            <Avatar name="Sam Rivera" size="sm" />
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-ink">Sam</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-dim">
                <span className="text-[#7db6f7]">@FirefliesAI</span> summarize the conversation
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#4a154b]">
              <SlackIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-ink">FireFlies AI Clone</p>
              <p className="mt-1 text-[12.5px] font-medium text-ink-dim">
                Summary of the thread
              </p>
              <ul className="mt-1.5 space-y-1.5 text-[12px] leading-relaxed text-ink-faint">
                <li>• Sam confirmed the Q3 timeline.</li>
                <li>• The design review moved to Friday.</li>
                <li>• Legal sign-off is still pending.</li>
              </ul>
            </div>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="mt-4 flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-2.5"
        >
          <SlackIcon className="h-4 w-4 shrink-0" />
          <input
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            placeholder="@FirefliesAI Recap this thread"
            aria-label="Slack command"
            className="min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none placeholder:text-ink-faint"
          />
          <button
            type="submit"
            aria-label="Send Slack command"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#2f7d5b] text-white transition-colors hover:bg-[#256448]"
          >
            <Send className="h-3.5 w-3.5" aria-hidden />
          </button>
        </form>
      </div>

      <div className="mt-8 flex items-center gap-4">
        <SlackIcon className="h-7 w-7" />
        <Logo size={26} />
      </div>

      <h1 className="mt-5 text-[20px] font-semibold tracking-tight text-ink">
        Bring FireFlies AI Clone into Slack
      </h1>
      <p className="mt-2 max-w-md text-[14px] leading-relaxed text-ink-dim">
        Tag <span className="text-ink">@FirefliesAI</span>. Get answers, summaries, and more.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/integrations?connect=slack")}
          className="flex h-11 items-center gap-2 rounded-lg bg-[linear-gradient(145deg,#7c3aed,#6d28d9)] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#6d28d9]"
        >
          Connect Slack
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => router.push("/integrations?connect=slack")}
          className="flex h-11 items-center rounded-lg border border-line bg-elevated px-5 text-[14px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-control"
        >
          Manage
        </button>
      </div>
    </div>
  );
}

export default SlackAssistantPage;
