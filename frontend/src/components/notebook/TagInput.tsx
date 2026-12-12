"use client";

import { Plus, X } from "lucide-react";
import { useMemo, useState, type KeyboardEvent } from "react";

import { cn } from "@/lib/cn";
import type { NoteTagCount } from "@/types/note";

export interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: NoteTagCount[];
  disabled?: boolean;
  id?: string;
}

const MAX_TAGS = 12;

/** Simple comma/Enter tag editor with suggestions from the tag directory. */
export function TagInput({ value, onChange, suggestions = [], disabled = false, id }: TagInputProps) {
  const [draft, setDraft] = useState("");

  const available = useMemo(
    () =>
      suggestions
        .filter(
          (tag) =>
            !value.includes(tag.name) &&
            draft.trim().length > 0 &&
            tag.name.includes(draft.trim().toLowerCase()),
        )
        .slice(0, 5),
    [suggestions, value, draft],
  );

  const add = (raw: string) => {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, " ");
    if (!tag || value.includes(tag) || value.length >= MAX_TAGS) return;
    onChange([...value, tag]);
    setDraft("");
  };

  const remove = (tag: string) => {
    onChange(value.filter((item) => item !== tag));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && value.length > 0) {
      remove(value[value.length - 1]);
    }
  };

  return (
    <div>
      <div
        className={cn(
          "flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 transition-colors focus-within:border-accent/60",
          disabled && "opacity-60",
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md border border-accent/25 bg-accent-soft px-1.5 py-0.5 text-[11.5px] text-accent-ink"
          >
            #{tag}
            <button
              type="button"
              onClick={() => remove(tag)}
              disabled={disabled}
              aria-label={`Remove tag ${tag}`}
              className="rounded-full p-0.5 transition-colors hover:bg-black/20 disabled:opacity-50"
            >
              <X className="h-2.5 w-2.5" aria-hidden />
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={draft}
          disabled={disabled || value.length >= MAX_TAGS}
          placeholder={value.length === 0 ? "Add tags…" : ""}
          onKeyDown={onKeyDown}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            if (draft.trim()) add(draft);
          }}
          className="h-6 min-w-[8rem] flex-1 bg-transparent px-1 text-[12.5px] text-ink outline-none placeholder:text-ink-faint"
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[11px] text-ink-faint">
        <span>Press Enter or comma to add · up to {MAX_TAGS}</span>
        {available.length > 0 ? (
          <span className="flex items-center gap-1">
            <Plus className="h-3 w-3" aria-hidden />
            {available.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => add(tag.name)}
                className="rounded border border-line px-1.5 py-0.5 text-[10.5px] text-ink-dim hover:border-line-strong hover:text-ink"
              >
                #{tag.name}
              </button>
            ))}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default TagInput;
