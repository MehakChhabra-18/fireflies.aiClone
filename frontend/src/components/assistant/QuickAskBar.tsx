"use client";

import { ArrowUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { cn } from "@/lib/cn";

export interface QuickAskBarProps {
  placeholder: string;
  suggestions?: string[];
  className?: string;
}

/** Compact AskFred hand-off used at the bottom of the assistant screens. */
export function QuickAskBar({ placeholder, suggestions = [], className }: QuickAskBarProps) {
  const router = useRouter();
  const [value, setValue] = useState("");

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const question = value.trim();
    if (!question) return;
    router.push(`/askfred?q=${encodeURIComponent(question)}`);
  };

  return (
    <div className={cn("w-full", className)}>
      {suggestions.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => setValue(suggestion)}
              className="rounded-md bg-control px-3 py-2 text-[12.5px] font-medium text-ink-dim transition-colors hover:bg-control-hover hover:text-ink"
            >
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={submit}
        className="flex h-[56px] w-full items-center gap-3 rounded-[10px] border border-line bg-elevated px-4 transition-colors focus-within:border-accent/50"
      >
        <label htmlFor="quick-ask" className="sr-only">
          {placeholder}
        </label>
        <input
          id="quick-ask"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-faint"
        />
        <button
          type="submit"
          aria-label="Send"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] bg-[linear-gradient(145deg,#7c3aed,#5b21b6)] text-white transition-colors hover:bg-[#6d28d9]"
        >
          <ArrowUp className="h-4 w-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}

export default QuickAskBar;
