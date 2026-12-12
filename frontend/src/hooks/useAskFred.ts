"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { askfredApi, isAbortError } from "@/lib/api";
import {
  chatTitle,
  createChatId,
  getChat,
  upsertChat,
} from "@/lib/chatHistory";
import type { AskFredMessage } from "@/types/chat";
import type { AskFredTurn } from "@/types/transcript";

export type { AskFredMessage } from "@/types/chat";

/** Earlier turns sent with each question so follow-ups make sense. */
const HISTORY_TURNS = 8;

export interface UseAskFredResult {
  messages: AskFredMessage[];
  pending: boolean;
  error: string | null;
  /** Resolves true when the answer arrived; false on failure (the caller restores the draft). */
  ask: (question: string, meetingId: string | null) => Promise<boolean>;
  clear: () => void;
}

export interface UseAskFredOptions {
  /** Opens a saved chat when the sidebar links to `/askfred?chat=...`. */
  initialChatId?: string | null;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "AskFred could not answer right now. Please try again.";
}

/**
 * Conversation state for AskFred. Completed conversations are saved in this browser
 * so the sidebar can list, pin and delete them.
 */
export function useAskFred(options: UseAskFredOptions = {}): UseAskFredResult {
  const { initialChatId = null } = options;
  const [messages, setMessages] = useState<AskFredMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const nextId = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const chatIdRef = useRef<string | null>(initialChatId);
  const chatTitleRef = useRef<string | null>(null);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  // Load a saved chat after mount so server rendering and hydration stay empty.
  useEffect(() => {
    chatIdRef.current = initialChatId;
    chatTitleRef.current = null;

    if (!initialChatId) {
      const timer = window.setTimeout(() => setMessages([]), 0);
      return () => window.clearTimeout(timer);
    }

    const stored = getChat(initialChatId);
    const timer = window.setTimeout(() => {
      if (stored) {
        chatTitleRef.current = stored.title;
        nextId.current = stored.messages.length;
        setMessages(stored.messages);
      } else {
        setMessages([]);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialChatId]);

  const ask = useCallback(
    async (question: string, meetingId: string | null): Promise<boolean> => {
      const trimmed = question.trim();
      if (!trimmed || pendingRef.current) return false;

      pendingRef.current = true;
      const history: AskFredTurn[] = messages.slice(-HISTORY_TURNS).map((message) => ({
        role: message.role,
        content: message.content,
      }));
      nextId.current += 1;
      const userMessage: AskFredMessage = { id: `user-${nextId.current}`, role: "user", content: trimmed };
      setMessages((current) => [...current, userMessage]);
      setPending(true);
      setError(null);

      const controller = new AbortController();
      controllerRef.current = controller;
      try {
        const answer = await askfredApi.ask(
          { question: trimmed, meetingId, history },
          controller.signal,
        );
        nextId.current += 1;
        const assistantMessage: AskFredMessage = {
          id: `assistant-${nextId.current}`,
          role: "assistant",
          content: answer.answer,
          answer,
        };
        const nextMessages = [...messages, userMessage, assistantMessage];
        setMessages(nextMessages);

        const chatId = chatIdRef.current ?? createChatId();
        chatIdRef.current = chatId;
        const title = chatTitleRef.current ?? chatTitle(trimmed);
        chatTitleRef.current = title;
        const existing = getChat(chatId);
        upsertChat({
          id: chatId,
          title,
          pinned: existing?.pinned ?? false,
          updatedAt: new Date().toISOString(),
          messages: nextMessages,
        });
        return true;
      } catch (caught: unknown) {
        if (isAbortError(caught)) return false;
        setError(messageOf(caught));
        setMessages((current) => current.filter((message) => message.id !== userMessage.id));
        return false;
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    },
    [messages],
  );

  const clear = useCallback(() => {
    controllerRef.current?.abort();
    setMessages([]);
    setError(null);
    chatIdRef.current = null;
    chatTitleRef.current = null;
  }, []);

  return { messages, pending, error, ask, clear };
}

export default useAskFred;
