"use client";

import { ArrowUp, MessageCircle, Mic, Paperclip, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { CreateBotWizard } from "@/components/bots/CreateBotWizard";
import { useToast } from "@/components/common/Toast";
import { FredBotsIcon } from "@/components/sidebar/BrandIcons";
import { askfredApi } from "@/lib/api";
import { CURRENT_USER } from "@/lib/constants";
import { cn } from "@/lib/cn";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const WELCOME: ChatMessage[] = [
  {
    id: "welcome-1",
    role: "assistant",
    content: `Hi ${CURRENT_USER.name.toUpperCase()}, I'm Fred. Glad to be on your team.`,
  },
  {
    id: "welcome-2",
    role: "assistant",
    content:
      "Give me a job and I'll see it through. I can dig into your meetings, research on the web, and work inside the apps you already use, like Slack, Gmail, HubSpot, Notion and Jira. You get finished work back: docs, decks, dashboards and trackers that stay up to date. If something repeats, I'll run it on a schedule.",
  },
];

const ROLES = [
  {
    label: "Account Executive",
    emoji: "↗",
    prompt: "What are the biggest deal risks and next steps across my recent meetings?",
  },
  {
    label: "Customer Success",
    emoji: "👥",
    prompt: "Which customers need follow-up after my recent meetings?",
  },
  {
    label: "Support",
    emoji: "💬",
    prompt: "What support issues came up in my recent meetings?",
  },
  {
    label: "On-call",
    emoji: "☰",
    prompt: "What incidents or unresolved follow-ups came up recently?",
  },
];

function messageId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function BotsPage() {
  const toast = useToast();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(WELCOME);
  const [pending, setPending] = useState(false);
  const lastMessageRef = useRef<HTMLDivElement>(null);
  const lastUserRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef<HTMLDivElement>(null);

  const hasUserMessage = messages.some((item) => item.role === "user");
  const lastUserIndex = messages.reduce(
    (last, item, index) => (item.role === "user" ? index : last),
    -1,
  );

  useEffect(() => {
    const open = () => setWizardOpen(true);
    window.addEventListener("meetly:new-bot", open);
    return () => window.removeEventListener("meetly:new-bot", open);
  }, []);

  useEffect(() => {
    if (messages.length === WELCOME.length && !pending) return;
    if (pending) {
      pendingRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      return;
    }
    const last = messages[messages.length - 1];
    if (last?.role === "assistant") {
      lastUserRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    lastMessageRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || pending) return;

    const history = messages
      .filter((item) => !item.id.startsWith("welcome"))
      .map(({ role, content }) => ({ role, content }));

    setMessages((current) => [...current, { id: messageId("user"), role: "user", content: clean }]);
    setMessage("");
    setPending(true);

    try {
      const answer = await askfredApi.ask({ question: clean, meetingId: null, history });
      const references =
        answer.references.length > 0
          ? `\n\nBased on ${answer.references.length} transcript ${
              answer.references.length === 1 ? "reference" : "references"
            } from ${[...new Set(answer.references.map((item) => item.meetingTitle))].slice(0, 2).join(", ")}.`
          : "";
      setMessages((current) => [
        ...current,
        {
          id: messageId("assistant"),
          role: "assistant",
          content: `${answer.answer}${references}`,
        },
      ]);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Please try again in a moment.";
      toast.error("Fred couldn't answer", detail);
      setMessages((current) => [
        ...current,
        {
          id: messageId("assistant"),
          role: "assistant",
          content:
            "I couldn't reach your meeting library just now. Check that the backend is running, then try again.",
        },
      ]);
    } finally {
      setPending(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(message);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(message);
    }
  };

  return (
    <div className="relative flex h-[calc(100dvh-72px)] w-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-[1070px] min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-6 pt-4">
        <div className="mx-auto flex h-10 items-center gap-1 rounded-full border border-line bg-elevated px-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft">
            <FredBotsIcon className="h-5 w-5" />
          </span>
          {["Artifacts", "Routines", "Skills"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => toast.info(tab, `${tab} are part of the local Bots demo.`)}
              className="rounded-full px-3 py-1.5 text-[13.5px] text-ink-dim transition-colors hover:bg-control hover:text-ink"
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="mt-10 space-y-4" aria-live="polite">
          {messages.map((item, index) => (
            <div
              key={item.id}
              ref={
                index === messages.length - 1
                  ? lastMessageRef
                  : index === lastUserIndex
                    ? lastUserRef
                    : undefined
              }
              className={cn(
                "whitespace-pre-wrap text-[14.5px] leading-relaxed",
                item.role === "user"
                  ? "ml-auto max-w-[620px] rounded-xl border border-accent/30 bg-accent/15 px-5 py-4 text-ink"
                  : "max-w-[760px] rounded-xl bg-elevated px-5 py-4 text-ink-dim",
              )}
            >
              {item.content}
            </div>
          ))}

          {pending ? (
            <div
              ref={pendingRef}
              className="flex max-w-[760px] items-center gap-2 rounded-xl bg-elevated px-5 py-4 text-[13px] text-ink-faint"
            >
              <span className="flex gap-1" aria-hidden>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:120ms]" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:240ms]" />
              </span>
              Fred is reading your meetings…
            </div>
          ) : null}

          {!hasUserMessage ? (
            <div className="rounded-xl bg-elevated px-5 py-4">
              <p className="text-[14px] font-semibold text-ink">Start as a role</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {ROLES.map((role) => (
                  <button
                    key={role.label}
                    type="button"
                    onClick={() => void send(role.prompt)}
                    className="flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3 text-[12.5px] text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
                  >
                    <span aria-hidden>{role.emoji}</span>
                    {role.label}
                  </button>
                ))}
              </div>
              <p className="mt-5 text-[14px] font-semibold text-ink">Suggested for you</p>
              <span className="app-skeleton mt-3 block h-4 w-[150px] rounded" />
              <p className="mt-5 text-[13.5px] text-ink-dim">
                Pick one, or tell me what you&apos;re working on.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1070px] px-6 pb-2">
        <form onSubmit={submit} className="rounded-xl border border-line bg-elevated px-4 py-3">
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder="Message Fred"
            className="w-full resize-none bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-faint"
          />
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-3 text-ink-faint">
              <button
                type="button"
                onClick={() => toast.info("Attach", "File attachments are a local UI demo.")}
                aria-label="Attach file"
                className="transition-colors hover:text-ink"
              >
                <Paperclip className="h-[18px] w-[18px]" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => toast.info("Templates", "Template picker is a local UI demo.")}
                aria-label="Templates"
                className="transition-colors hover:text-ink"
              >
                <Sparkles className="h-[18px] w-[18px]" aria-hidden />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => toast.info("Microphone", "Voice input is a local UI demo.")}
                aria-label="Use microphone"
                className="text-ink-faint transition-colors hover:text-ink"
              >
                <Mic className="h-[18px] w-[18px]" aria-hidden />
              </button>
              <button
                type="submit"
                aria-label="Send message"
                disabled={!message.trim() || pending}
                className="flex h-8 w-8 items-center justify-center rounded-[7px] bg-accent text-white transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        </form>
        <div className="mt-2 flex items-center justify-between px-1 text-[11.5px] text-ink-faint">
          <button
            type="button"
            onClick={() => toast.info("Feedback", "Share feedback is a local UI demo.")}
            className="flex items-center gap-1.5 transition-colors hover:text-ink"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden />
            Share Feedback
          </button>
          <span>/ to use a skill</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => toast.info("Get started", "Onboarding checklist: 1 of 7 steps complete.")}
        className="absolute bottom-[116px] right-6 hidden h-10 items-center gap-2.5 rounded-full border border-line bg-elevated px-4 text-[12.5px] font-medium text-ink-dim shadow-[0_8px_24px_rgba(0,0,0,0.25)] lg:flex"
      >
        <span className="h-2.5 w-2.5 rounded-full border-2 border-accent" aria-hidden />
        Get started · 1/7
      </button>
      <button
        type="button"
        onClick={() => toast.info("Help", "Bots is a local UI demo.")}
        aria-label="Help"
        className="absolute bottom-6 right-6 hidden h-12 w-12 items-center justify-center rounded-full bg-[#d9d0ff] text-[24px] font-semibold text-[#1b142c] shadow-lg lg:flex"
      >
        ?
      </button>

      <CreateBotWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onCreated={() => setWizardOpen(false)}
      />
    </div>
  );
}

export default BotsPage;
