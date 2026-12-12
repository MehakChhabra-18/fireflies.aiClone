"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/sidebar/Logo";
import { SidebarLink } from "@/components/sidebar/SidebarLink";
import { useHealth } from "@/hooks/useHealth";
import { PRIMARY_NAV, SECONDARY_NAV } from "@/lib/constants";
import { cn } from "@/lib/cn";

export interface SidebarProps {
  /** Mobile drawer visibility (desktop sidebar is always visible). */
  open: boolean;
  onClose: () => void;
}

function ApiStatus() {
  const { status, refresh } = useHealth();

  const dotClass =
    status === "online"
      ? "bg-success"
      : status === "offline"
        ? "bg-danger"
        : "bg-ink-faint animate-pulse";

  const label =
    status === "online" ? "API online" : status === "offline" ? "API offline" : "Checking API…";

  return (
    <button
      type="button"
      onClick={refresh}
      title="Ping the backend health endpoint"
      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[12px] text-ink-faint transition-colors hover:bg-white/[0.04] hover:text-ink-dim"
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)} aria-hidden />
      <span className="truncate">{label}</span>
    </button>
  );
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      {open ? (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-line bg-surface transition-transform duration-200 ease-out",
          "lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Primary"
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-4">
          <Link href="/" className="flex items-center gap-2.5" onClick={onClose}>
            <Logo />
            <span className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-semibold tracking-tight text-ink">Fireflies.ai</span>
              <span className="rounded border border-accent/30 bg-accent-soft px-1 py-px text-[9px] font-semibold uppercase tracking-wider text-accent-ink">
                Clone
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-white/[0.05] hover:text-ink lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <nav className="flex flex-col gap-0.5 px-2.5 pt-1">
          {PRIMARY_NAV.map((item) => (
            <SidebarLink
              key={item.href}
              item={item}
              active={isActive(item.href)}
              onNavigate={onClose}
            />
          ))}
        </nav>

        <div className="mt-auto px-2.5 pb-3">
          <div className="mb-1.5 h-px bg-line" />
          <div className="flex flex-col gap-0.5">
            {SECONDARY_NAV.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                active={isActive(item.href)}
                onNavigate={onClose}
              />
            ))}
          </div>
          <div className="mt-1.5 h-px bg-line" />
          <ApiStatus />
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
