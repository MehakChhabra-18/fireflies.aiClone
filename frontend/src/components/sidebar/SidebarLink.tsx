import Link from "next/link";

import { cn } from "@/lib/cn";
import type { NavItem } from "@/types/nav";

export interface SidebarLinkProps {
  item: NavItem;
  active: boolean;
  /** Closes the mobile drawer after navigation. */
  onNavigate?: () => void;
}

/** Single navigation row used by the workspace sidebar. */
export function SidebarLink({ item, active, onNavigate }: SidebarLinkProps) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-[46px] items-center gap-5 rounded-[8px] px-3 text-[15px] font-medium tracking-[0.005em] transition-colors duration-150",
        active
          ? "bg-control text-ink"
          : "text-ink/90 hover:bg-elevated hover:text-ink",
      )}
    >
      <Icon
        className={cn(
          "h-[18px] w-[18px] shrink-0 transition-colors",
          active ? "text-ink" : "text-ink-dim group-hover:text-ink",
        )}
        strokeWidth={1.8}
        aria-hidden
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export default SidebarLink;
