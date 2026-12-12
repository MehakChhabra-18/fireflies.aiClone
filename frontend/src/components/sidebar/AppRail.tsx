"use client";

import { Fragment } from "react";
import { Smile } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/sidebar/Logo";
import { RAIL_BOTTOM_NAV, RAIL_NAV } from "@/lib/constants";
import { cn } from "@/lib/cn";
import type { NavItem } from "@/types/nav";

function isActive(pathname: string, match?: string | string[]): boolean {
  if (!match) return false;
  const matches = Array.isArray(match) ? match : [match];
  return matches.some((value) =>
    value === "/" ? pathname === "/" : pathname.startsWith(value),
  );
}

function RailLink({
  item,
  active,
  onNavigate,
  className,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
  className?: string;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-11 w-11 items-center justify-center rounded-[10px] border border-transparent transition-colors duration-150 rail-link",
        active ? "text-ink" : "text-ink-faint hover:bg-elevated hover:text-ink",
        className,
      )}
    >
      {active ? (
        <span
          className="rail-active-bg absolute inset-x-0 -inset-y-[5px] rounded-[10px] bg-control/80"
          aria-hidden
        />
      ) : null}
      <Icon className="relative h-[22px] w-[22px]" strokeWidth={1.65} aria-hidden />
      {item.label === "AI note" ? (
        <span
          className="absolute right-[7px] top-[7px] z-10 h-[6px] w-[6px] rounded-full bg-success ring-2 ring-shell"
          aria-hidden
        />
      ) : null}
      <span
        aria-hidden
        className="pointer-events-none absolute left-[calc(100%+17px)] top-1/2 z-[60] -translate-y-1/2 whitespace-nowrap rounded-md border border-line bg-overlay px-3 py-2 text-[12.5px] font-medium text-ink opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.38)] transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {item.label}
      </span>
    </Link>
  );
}

/** Narrow icon rail that anchors the whole application. */
export function AppRail({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  const toggleTheme = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      window.localStorage.setItem("fireflies-theme", next);
    } catch {
      // Storage can be disabled; the in-memory theme still applies.
    }
  };

  return (
    <nav
      aria-label="Product navigation"
      className="app-rail flex h-full w-[60px] shrink-0 flex-col items-center border-r border-line/70 bg-shell pt-4"
    >
      <Link
        href="/"
        onClick={onNavigate}
        aria-label="Fireflies home"
        className="app-rail-logo flex h-8 w-8 items-center justify-center"
      >
        <Logo size={32} />
      </Link>

      <div className="app-rail-top mt-[29px] flex flex-col items-center gap-[11px]">
        {RAIL_NAV.map((item, index) => (
          <Fragment key={`${item.label}-${item.href}`}>
            <RailLink
              item={item}
              active={isActive(pathname, item.activeMatch)}
              onNavigate={onNavigate}
            />
            {index === 4 || index === 6 ? (
              <span className="rail-divider my-[3px] h-px w-6 bg-line" aria-hidden />
            ) : null}
          </Fragment>
        ))}
      </div>

      <div className="app-rail-bottom mt-auto flex flex-col items-center gap-2.5 pb-5">
        {RAIL_BOTTOM_NAV.map((item) => (
          <RailLink
            key={`${item.label}-${item.href}`}
            item={item}
            active={isActive(pathname, item.activeMatch)}
            onNavigate={onNavigate}
          />
        ))}
        <button
          type="button"
          onClick={toggleTheme}
          title="Toggle appearance"
          aria-label="Toggle appearance"
          className="flex h-10 w-10 items-center justify-center rounded-[8px] text-ink-faint transition-colors duration-150 hover:bg-elevated hover:text-ink"
        >
          <Smile className="h-[21px] w-[21px]" strokeWidth={1.8} aria-hidden />
        </button>
      </div>
    </nav>
  );
}

export default AppRail;
