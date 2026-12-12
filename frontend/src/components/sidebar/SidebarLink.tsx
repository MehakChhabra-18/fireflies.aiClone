import Link from "next/link";

import { cn } from "@/lib/cn";
import type { NavItem } from "@/types/nav";

export interface SidebarLinkProps {
  item: NavItem;
  active: boolean;
  /** Closes the mobile drawer after navigation. */
  onNavigate?: () => void;
}

/** Single navigation row used by every sidebar group. */
export function SidebarLink({ item, active, onNavigate }: SidebarLinkProps) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] transition-colors duration-150",
        active
          ? "bg-white/[0.07] font-medium text-ink"
          : "text-ink-dim hover:bg-white/[0.04] hover:text-ink",
      )}
    >
      <Icon
        className={cn(
          "h-4 w-4 shrink-0 transition-colors",
          active ? "text-accent-ink" : "text-ink-faint group-hover:text-ink-dim",
        )}
        aria-hidden
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export default SidebarLink;
