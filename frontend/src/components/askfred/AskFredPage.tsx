"use client";

import { Sparkles, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { AskFredComposer } from "@/components/askfred/AskFredComposer";
import { AskFredConversation } from "@/components/askfred/AskFredConversation";
import { useAskFred } from "@/hooks/useAskFred";
import { useMeetingOptions } from "@/hooks/useMeetingOptions";
import { cn } from "@/lib/cn";

const ALL_MEETINGS = "";

/** AskFred route: a grounded question box scoped to one meeting or to the whole library. */
export function AskFredPage({
  initialQuestion = "",
  initialChatId = null,
  initialMeetingId = null,
}: {
  initialQuestion?: string;
  initialChatId?: string | null;
  initialMeetingId?: string | null;
}) {
  const conversation = useAskFred({ initialChatId });
  const meetings = useMeetingOptions();
  const [scope, setScope] = useState<string>(initialMeetingId ?? ALL_MEETINGS);
  const [draft, setDraft] = useState(initialQuestion);
  const autoAsked = useRef(false);
  const askRef = useRef(conversation.ask);

  useEffect(() => {
    askRef.current = conversation.ask;
  }, [conversation.ask]);

  const meetingOptions = useMemo(
    () => (meetings.status === "ready" ? meetings.options : []),
    [meetings],
  );

  // A question handed over from a scoped link is asked once on arrival.
  // When Home also passes a meeting id, wait for the meeting options so the
  // answer is grounded in that meeting; fall back to all meetings if it is gone.
  useEffect(() => {
    const question = initialQuestion.trim();
    if (!question || autoAsked.current) return;
    if (initialMeetingId && meetings.status === "loading") return;
    const targetId =
      initialMeetingId && meetingOptions.some((option) => option.id === initialMeetingId)
        ? initialMeetingId
        : null;
    autoAsked.current = true;
    void askRef.current(question, targetId).then((ok) => {
      if (ok) setDraft("");
    });
  }, [initialQuestion, initialMeetingId, meetings.status, meetingOptions]);

  const selectedMeetingId =
    scope === ALL_MEETINGS
      ? null
      : meetingOptions.some((option) => option.id === scope)
        ? scope
        : null;
  const selectedOption = meetingOptions.find((option) => option.id === selectedMeetingId);
  const scopeLabel =
    selectedMeetingId === null ? "all your meetings" : (selectedOption?.title ?? "this meeting");

  const send = async (question: string) => {
    const ok = await conversation.ask(question, selectedMeetingId);
    if (ok && question === draft) setDraft("");
    return ok;
  };

  const canClear = conversation.messages.length > 0 && !conversation.pending;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-accent-ink">
            <Sparkles className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-semibold tracking-tight text-ink">AskFred</h1>
              <Badge tone="accent">Grounded in your meetings</Badge>
            </div>
            <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-faint">
              Ask questions about what was said, decided and assigned. AskFred answers only from your saved meetings.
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
          icon={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
        >
          Clear conversation
        </Button>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <label htmlFor="askfred-scope" className="text-[12.5px] font-medium text-ink-dim">
          Answer from
        </label>
        <div className="min-w-0 sm:w-80">
          <select
            id="askfred-scope"
            value={selectedMeetingId ?? ALL_MEETINGS}
            disabled={meetings.status !== "ready" || conversation.pending}
            onChange={(event) => setScope(event.target.value)}
            className={cn(
              "h-9 w-full truncate rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors hover:border-line-strong focus:border-accent/60 disabled:opacity-60",
            )}
          >
            <option value={ALL_MEETINGS}>All meetings</option>
            {meetings.status === "ready"
              ? meetings.options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.title}
                  </option>
                ))
              : null}
          </select>
        </div>
        {meetings.status === "loading" ? (
          <span className="text-[12px] text-ink-faint">Loading meetings…</span>
        ) : null}
        {meetings.status === "error" ? (
          <span role="alert" className="text-[12px] text-danger">
            {meetings.message}
          </span>
        ) : null}
      </div>

      <AskFredConversation
        messages={conversation.messages}
        pending={conversation.pending}
        error={conversation.error}
        scopeLabel={scopeLabel}
        disabled={conversation.pending}
        onSuggest={(question) => void send(question)}
      />

      <AskFredComposer
        value={draft}
        onChange={setDraft}
        disabled={conversation.pending}
        placeholder={`Ask about ${selectedMeetingId === null ? "all your meetings" : "this meeting"}…`}
        onSubmit={() => void send(draft)}
      />

      <p className="text-[11.5px] leading-relaxed text-ink-faint">
        Conversations are saved in this browser. Pin or delete them from the Chats list in the
        sidebar. Check the sources on any answer before acting on it.
      </p>
    </div>
  );
}

export default AskFredPage;
