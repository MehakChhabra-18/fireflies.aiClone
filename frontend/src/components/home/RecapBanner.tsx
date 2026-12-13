"use client";

import { ArrowRight } from "lucide-react";

export interface RecapBannerProps {
  onOpen: () => void;
}

/** Visual 2026 recap banner. The destination is an honest demo placeholder. */
export function RecapBanner({ onOpen }: RecapBannerProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="View the 2026 Recap placeholder"
      className="group relative flex h-[62px] w-full items-center overflow-hidden rounded-[10px] border border-[#2b2355] bg-[#17123a] px-5 text-left transition-colors hover:border-[#3b3170]"
    >
      <span className="relative z-10 flex min-w-0 items-center gap-4">
        <span className="truncate text-[19px] font-bold tracking-[-0.02em] text-white sm:text-[20px]">
          Your <span className="text-[#ff7a9c]">2026 Recap</span> is here
        </span>
        <span className="hidden shrink-0 items-center gap-1.5 text-[13px] font-medium text-white/55 transition-colors group-hover:text-white/80 sm:flex">
          View Recap <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </span>
      </span>

      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-[46%] overflow-hidden"
      >
        <span className="absolute -right-8 -top-10 h-24 w-24 rounded-full bg-[#f472b6]/55 blur-2xl" />
        <span className="absolute right-12 top-0 h-20 w-20 rounded-full bg-[#60a5fa]/45 blur-2xl" />
        <span className="absolute -bottom-10 right-2 h-24 w-24 rounded-full bg-[#fbbf24]/35 blur-2xl" />
        <span className="absolute inset-0 bg-[linear-gradient(90deg,#17123a_0%,rgba(23,18,58,0.72)_35%,transparent_100%)]" />
      </span>
    </button>
  );
}

export default RecapBanner;
