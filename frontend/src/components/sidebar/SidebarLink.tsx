import Link from "next/link";

import { cn } from "@/lib/cn";
import type { NavItem } from "@/types/nav";

export interface SidebarLinkProps {
  item: NavItem;
  active: boolean;
  /** Closes the mobile drawer after navigation. */
  onNavigate?: () => void;
  /** Slightly deeper inset used by the bottom Connectors row. */
  inset?: boolean;
}

/** Single navigation row used by the workspace sidebar. */
export function SidebarLink({ item, active, onNavigate, inset = false }: SidebarLinkProps) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-[47px] items-center rounded-[8px] text-[16px] font-normal tracking-[0.005em] transition-colors duration-150",
        inset ? "gap-[13px] pl-[15px] pr-3" : "gap-[21px] pl-[9px] pr-3",
        active
          ? "bg-control text-ink"
          : "text-ink-dim hover:bg-elevated hover:text-ink",
      )}
    >
      <Icon
        className={cn(
          "h-[18px] w-[18px] shrink-0 transition-colors",
          active ? "text-ink" : "text-[#a6a6ae] group-hover:text-ink",
        )}
        strokeWidth={1.7}
        aria-hidden
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export default SidebarLink;
