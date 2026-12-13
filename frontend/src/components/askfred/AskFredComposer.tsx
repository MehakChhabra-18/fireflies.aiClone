"use client";

import { Send } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";

import { Button } from "@/components/common/Button";
import { cn } from "@/lib/cn";

export const MAX_QUESTION_CHARS = 1000;

export interface AskFredComposerProps {
  /** Input id; the dedicated chat page uses its own id. */
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  placeholder: string;
}

/** Question input: Enter sends, Shift+Enter adds a line, and sending is blocked while busy. */
export function AskFredComposer({
  id,
  value,
  onChange,
  onSubmit,
  disabled,
  placeholder,
}: AskFredComposerProps) {
  const inputId = id ?? "askfred-question";
  const [focused, setFocused] = useState(false);
  const trimmed = value.trim();
  const canSend = trimmed.length > 0 && !disabled && value.length <= MAX_QUESTION_CHARS;

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (canSend) onSubmit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form
      onSubmit={submit}
      className={cn(
        "rounded-xl border bg-surface p-2 transition-colors",
        focused ? "border-accent/60" : "border-line",
      )}
    >
      <label htmlFor={inputId} className="sr-only">
        Ask a question about your meetings
      </label>
      <textarea
        id={inputId}
        value={value}
        rows={2}
        disabled={disabled}
        maxLength={MAX_QUESTION_CHARS + 50}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="block w-full resize-none bg-transparent px-2 py-1.5 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-ink-faint disabled:opacity-60"
      />
      <div className="mt-1 flex items-center justify-between gap-3 px-1">
        <span
          className={cn(
            "text-[11.5px] tabular-nums",
            value.length > MAX_QUESTION_CHARS ? "text-danger" : "text-ink-faint",
          )}
        >
          {value.length > MAX_QUESTION_CHARS
            ? `${value.length - MAX_QUESTION_CHARS} characters over the limit`
            : "Enter to send · Shift+Enter for a new line"}
        </span>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          loading={disabled}
          disabled={!canSend}
          icon={disabled ? undefined : <Send className="h-3.5 w-3.5" aria-hidden />}
        >
          {disabled ? "Thinking…" : "Send"}
        </Button>
      </div>
    </form>
  );
}

export default AskFredComposer;
