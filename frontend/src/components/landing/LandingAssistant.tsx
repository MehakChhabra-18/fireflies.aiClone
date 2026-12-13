"use client";

import { ArrowUp, MessageCircle, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { LandingLogo } from "@/components/landing/LandingLogo";
import { siteAssistantApi } from "@/lib/api";
import type { SiteAssistantTurn } from "@/types/siteAssistant";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const GREETING: ChatMessage = {
  id: "greeting",
  role: "assistant",
  content: "Hi! I'm the FireFlies AI Clone assistant. How can I help you?",
};

const SUGGESTIONS = [
  "How do I upload a recording?",
  "What can AskFred do?",
  "Is my data secure?",
];

/**
 * Public landing-page assistant. It opens with a greeting and answers questions
 * about FireFlies AI Clone and its features through the backend site-assistant
 * endpoint (Gemini first, Groq fallback, local site guide last).
 */
export function LandingAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, pending, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const send = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || pending) return;

    setValue("");
    setError(null);
    nextId.current += 1;
    const userMessage: ChatMessage = {
      id: `user-${nextId.current}`,
      role: "user",
      content: trimmed,
    };
    setMessages((current) => [...current, userMessage]);
    setPending(true);

    const history: SiteAssistantTurn[] = messages
      .filter((message) => message.id !== "greeting")
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content }));

    try {
      const answer = await siteAssistantApi.ask({ question: trimmed, history });
      nextId.current += 1;
      setMessages((current) => [
        ...current,
        { id: `assistant-${nextId.current}`, role: "assistant", content: answer.answer },
      ]);
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The assistant could not answer right now. Please try again.",
      );
      setMessages((current) => current.filter((message) => message.id !== userMessage.id));
      setValue(trimmed);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="fixed bottom-[18px] right-[18px] z-50 flex flex-col items-end gap-3">
      {open ? (
        <div
          role="dialog"
          aria-label="FireFlies AI Clone assistant"
          className="flex h-[min(540px,74dvh)] w-[calc(100vw-2rem)] max-w-[384px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#15102a] text-white shadow-[0_24px_70px_rgba(0,0,0,0.5)]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#10082D] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <LandingLogo size={24} />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold">FireFlies AI Clone</p>
                <p className="text-[11px] text-white/55">Site assistant</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="-m-1 rounded-md p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </header>

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
            aria-live="polite"
          >
            {messages.map((message) =>
              message.role === "assistant" ? (
                <div key={message.id} className="flex gap-2">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#7047F5]/20 text-[#c4b5fd]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <p className="text-[12.5px] leading-relaxed text-white/80">{message.content}</p>
                </div>
              ) : (
                <div key={message.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-[#7047F5] px-3 py-2 text-[12.5px] leading-relaxed text-white">
                    {message.content}
                  </p>
                </div>
              ),
            )}

            {pending ? (
              <div className="flex items-center gap-2 text-[12px] text-white/55" role="status">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-[#c4b5fd]" aria-hidden />
                Thinking…
              </div>
            ) : null}

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200"
              >
                {error}
              </p>
            ) : null}

            {messages.length === 1 && !pending ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    className="rounded-full border border-white/15 px-2.5 py-1 text-[11.5px] text-white/70 transition-colors hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send(value);
            }}
            className="border-t border-white/10 p-3"
          >
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 transition-colors focus-within:border-[#7047F5]">
              <input
                ref={inputRef}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="Ask about the site or its features…"
                aria-label="Ask the FireFlies AI Clone assistant"
                className="min-w-0 flex-1 bg-transparent text-[12.5px] text-white outline-none placeholder:text-white/40"
              />
              <button
                type="submit"
                disabled={!value.trim() || pending}
                aria-label="Send message"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#7047F5] text-white transition-colors hover:bg-[#5c35e0] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between text-[10.5px] text-white/40">
              <span>Answers about FireFlies AI Clone</span>
              <Link href="/home" className="text-white/60 transition-colors hover:text-white">
                Open the app →
              </Link>
            </div>
          </form>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? "Close FireFlies AI Clone assistant" : "Open FireFlies AI Clone assistant"}
        aria-expanded={open}
        className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#7047F5] text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] transition-colors hover:bg-[#5c35e0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#10082D]"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden />
        ) : (
          <MessageCircle className="h-6 w-6" aria-hidden />
        )}
      </button>
    </div>
  );
}

export default LandingAssistant;
