"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { askfredApi, isAbortError } from "@/lib/api";
import type { AskFredAnswer, AskFredTurn } from "@/types/transcript";

/** Earlier turns sent with each question so follow-ups make sense. */
const HISTORY_TURNS = 8;

export interface AskFredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Present on assistant messages: the grounded answer with its references. */
  answer?: AskFredAnswer;
}

export interface UseAskFredResult {
  messages: AskFredMessage[];
  pending: boolean;
  error: string | null;
  /** Resolves true when the answer arrived; false on failure (the caller restores the draft). */
  ask: (question: string, meetingId: string | null) => Promise<boolean>;
  clear: () => void;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "AskFred could not answer right now. Please try again.";
}

/**
 * Conversation state for AskFred. History lives only in memory: a page refresh starts a new
 * conversation. Duplicate submissions are blocked while a request is in flight.
 */
export function useAskFred(): UseAskFredResult {
  const [messages, setMessages] = useState<AskFredMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const nextId = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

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
        setMessages((current) => [...current, assistantMessage]);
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
  }, []);

  return { messages, pending, error, ask, clear };
}

export default useAskFred;
