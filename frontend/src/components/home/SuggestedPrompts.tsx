"use client";

import { Sparkles } from "lucide-react";

import { SUGGESTED_PROMPTS } from "@/lib/constants";
import { cn } from "@/lib/cn";

export interface SuggestedPromptsProps {
  /** Fills the composer with the chosen prompt. */
  onSelect: (prompt: string) => void;
  className?: string;
}

/** Starter questions shown above the chat composer. */
export function SuggestedPrompts({ onSelect, className }: SuggestedPromptsProps) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {SUGGESTED_PROMPTS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelect(item.prompt)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5",
            "text-[12.5px] text-ink-dim transition-colors duration-150",
            "hover:border-accent/40 hover:bg-accent-soft hover:text-accent-ink",
          )}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          {item.label}
        </button>
      ))}
    </div>
  );
}

export default SuggestedPrompts;
