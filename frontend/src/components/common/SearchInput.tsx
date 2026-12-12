"use client";

import { Search, X } from "lucide-react";
import type { InputHTMLAttributes, KeyboardEvent } from "react";

import { cn } from "@/lib/cn";

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "onSubmit"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  /** Renders the ⌘K style shortcut hint on the right. */
  showShortcut?: boolean;
}

export function SearchInput({
  value,
  defaultValue,
  onValueChange,
  onSubmit,
  showShortcut = false,
  className,
  placeholder = "Search",
  ...props
}: SearchInputProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && onSubmit) {
      event.preventDefault();
      onSubmit(event.currentTarget.value);
    }
  };

  return (
    <div
      className={cn(
        "group flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3",
        "transition-colors duration-150 focus-within:border-accent/60 hover:border-line-strong",
        className,
      )}
    >
      <Search className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
      <input
        type="search"
        role="searchbox"
        value={value}
        defaultValue={defaultValue}
        placeholder={placeholder}
        onChange={onValueChange ? (event) => onValueChange(event.target.value) : undefined}
        onKeyDown={handleKeyDown}
        className="h-full w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {showShortcut ? (
        <kbd className="hidden shrink-0 rounded border border-line bg-elevated px-1.5 py-0.5 font-sans text-[11px] text-ink-faint sm:block">
          ⌘K
        </kbd>
      ) : null}
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onValueChange?.("")}
          className="shrink-0 text-ink-faint transition-colors hover:text-ink"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}

export default SearchInput;
