"use client";

import { MessageSquare, MessageSquarePlus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { AskFredComposer } from "@/components/askfred/AskFredComposer";
import { AskFredConversation } from "@/components/askfred/AskFredConversation";
import { Button } from "@/components/common/Button";
import { useAskFred } from "@/hooks/useAskFred";

const CHAT_SUGGESTIONS = [
  "Summarize my latest meeting",
  "What action items are open?",
  "What decisions were made this week?",
  "Draft a follow-up email from my last call",
] as const;

/**
 * The New Chat workspace. It is deliberately a separate route from AskFred:
 * the New Chat page starts a fresh conversation across all meetings, while
 * `/askfred` keeps its meeting picker and grounded-question layout.
 */
export function ChatPage({
  initialQuestion = "",
  initialChatId = null,
}: {
  initialQuestion?: string;
  initialChatId?: string | null;
}) {
  const conversation = useAskFred({ initialChatId });
  const [draft, setDraft] = useState(initialQuestion);
  const autoAsked = useRef(false);
  const askRef = useRef(conversation.ask);
  const clearRef = useRef(conversation.clear);

  useEffect(() => {
    askRef.current = conversation.ask;
    clearRef.current = conversation.clear;
  }, [conversation.ask, conversation.clear]);

  useEffect(() => {
    const question = initialQuestion.trim();
    if (!question || autoAsked.current) return;
    autoAsked.current = true;
    void askRef.current(question, null).then((ok) => {
      if (ok) setDraft("");
    });
  }, [initialQuestion]);

  useEffect(() => {
    const reset = () => {
      clearRef.current();
      setDraft("");
      // Drop any ?q= / ?chat= so a refresh cannot reopen the old conversation.
      window.history.replaceState(null, "", "/chat");
      window.setTimeout(() => document.getElementById("chat-question")?.focus(), 0);
    };
    window.addEventListener("fireflies:new-chat", reset);
    return () => window.removeEventListener("fireflies:new-chat", reset);
  }, []);

  const send = async (question: string) => {
    const ok = await conversation.ask(question, null);
    if (ok && question === draft) setDraft("");
    return ok;
  };

  const canClear = conversation.messages.length > 0 && !conversation.pending;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-accent-ink">
            <MessageSquare className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-ink">New Chat</h1>
            <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-faint">
              Start a fresh conversation about your meetings. Answers are grounded in your saved
              transcripts, summaries and action items.
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          disabled={!canClear}
          onClick={() => {
            conversation.clear();
            setDraft("");
          }}
          icon={<MessageSquarePlus className="h-3.5 w-3.5" aria-hidden />}
        >
          New chat
        </Button>
      </header>

      <AskFredConversation
        messages={conversation.messages}
        pending={conversation.pending}
        error={conversation.error}
        scopeLabel="all your meetings"
        disabled={conversation.pending}
        onSuggest={(question) => void send(question)}
        heading="Start a new chat"
        description="Ask about your meetings. Answers are grounded in your saved transcripts, summaries and action items."
        assistantName="Assistant"
        assistantIcon="message"
        suggestions={CHAT_SUGGESTIONS}
      />

      <AskFredComposer
        id="chat-question"
        value={draft}
        onChange={setDraft}
        disabled={conversation.pending}
        placeholder="Ask about all your meetings…"
        onSubmit={() => void send(draft)}
      />

      <p className="text-[11.5px] leading-relaxed text-ink-faint">
        This is your New Chat workspace. Need a scoped answer with a meeting picker and source
        citations? Open the separate{" "}
        <Link href="/askfred" className="text-accent-ink underline-offset-2 hover:underline">
          scoped assistant
        </Link>
        .
      </p>
    </div>
  );
}

export default ChatPage;
