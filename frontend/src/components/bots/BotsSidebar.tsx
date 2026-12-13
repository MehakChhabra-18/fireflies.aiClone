"use client";

import { Bot as BotIcon, Filter, LayoutGrid, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { useBots } from "@/hooks/useBots";
import { cn } from "@/lib/cn";

export function BotsSidebar({
  onNavigate,
  compact = false,
}: {
  onNavigate?: () => void;
  compact?: boolean;
}) {
  const bots = useBots();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? bots.filter((bot) => bot.name.toLowerCase().includes(needle)) : bots;
  }, [bots, query]);

  const createBot = () => {
    onNavigate?.();
    window.dispatchEvent(new Event("meetly:new-bot"));
  };

  return (
    <aside
      aria-label="Bots"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-line/70 bg-surface",
        compact ? "w-[300px] px-4" : "w-[370px] px-5",
      )}
    >
      <div className="flex h-[72px] items-center gap-2 border-b border-line/70">
        <span className="text-[14px] font-medium text-ink">Bots</span>
        <span className="text-[13px] text-ink-faint">{bots.length}</span>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={createBot}
          className="flex h-10 flex-1 items-center gap-2 rounded-md px-1 text-[14px] font-medium text-ink-dim transition-colors hover:text-ink"
        >
          <Plus className="h-4 w-4" aria-hidden />
          New bot
        </button>
        <label htmlFor="bots-search" className="sr-only">
          Search bots
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            id="bots-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-8 w-24 rounded-md border border-transparent bg-transparent pl-8 pr-1 text-[12px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-line focus:bg-elevated"
            placeholder=""
            aria-label="Search bots"
          />
        </div>
        <button
          type="button"
          aria-label="Filter bots"
          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
        >
          <Filter className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {bots.length === 0 ? (
        <div className="flex flex-1 flex-col items-center px-4 pt-14 text-center">
          <BotIcon className="h-6 w-6 text-ink-faint" strokeWidth={1.7} aria-hidden />
          <h2 className="mt-4 text-[14px] font-semibold text-ink">No bots yet</h2>
          <p className="mt-2 max-w-[230px] text-[13px] leading-relaxed text-ink-faint">
            Create a bot to handle recurring work, or start from a template.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={createBot}
              className="flex h-9 items-center rounded-md border border-line bg-elevated px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong"
            >
              See templates
            </button>
            <button
              type="button"
              onClick={createBot}
              className="flex h-9 items-center rounded-md bg-accent px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-accent-strong"
            >
              Create bot
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex-1 overflow-y-auto">
          <ul className="space-y-1">
            {filtered.map((bot) => (
              <li key={bot.id}>
                <button
                  type="button"
                  onClick={() => onNavigate?.()}
                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-[13px] text-ink-dim transition-colors hover:bg-elevated hover:text-ink"
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white"
                    style={{ backgroundColor: bot.color }}
                  >
                    {bot.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="truncate">{bot.name}</span>
                </button>
              </li>
            ))}
          </ul>
          {filtered.length === 0 ? (
            <p className="px-2 py-4 text-[12px] text-ink-faint">No bots match.</p>
          ) : null}
        </div>
      )}

      <div className="mt-auto border-t border-line/70 py-4">
        <button
          type="button"
          className="flex h-10 w-full items-center gap-3 rounded-md px-2 text-[13px] font-medium text-ink-dim transition-colors hover:bg-elevated hover:text-ink"
        >
          <LayoutGrid className="h-4 w-4 text-ink-faint" aria-hidden />
          Templates
          <span className="ml-auto text-[12px] text-ink-faint">106</span>
        </button>
      </div>
    </aside>
  );
}

export default BotsSidebar;
