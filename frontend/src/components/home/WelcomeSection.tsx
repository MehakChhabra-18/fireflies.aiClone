"use client";

import { useEffect, useState } from "react";

import { formatToday, greetingFor } from "@/lib/format";

interface Greeting {
  dateLabel: string;
  greeting: string;
}

/**
 * Greeting block at the top of the Home screen.
 *
 * Cache Components forbids reading the current time during prerender, so
 * the values are resolved on the client after mount. The line heights are
 * reserved up front to avoid any layout shift.
 */
export function WelcomeSection() {
  const [current, setCurrent] = useState<Greeting | null>(null);

  useEffect(() => {
    const now = new Date();
    // Deferred on purpose: Cache Components forbids reading the clock during
    // prerender, so this is the first moment the real date/greeting exist.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrent({ dateLabel: formatToday(now), greeting: greetingFor(now) });
  }, []);

  return (
    <header>
      <p
        className="min-h-[18px] text-[13px] text-ink-faint"
        suppressHydrationWarning
        aria-live="polite"
      >
        {current?.dateLabel ?? ""}
      </p>
      <h1 className="mt-1.5 min-h-[34px] text-[26px] font-semibold tracking-tight text-ink">
        {current ? `${current.greeting}, Mehak` : "\u00A0"}
      </h1>
      <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-dim">
        Ask anything about your meetings, or capture a new one to get started.
      </p>
    </header>
  );
}

export default WelcomeSection;
