import type { ComponentType } from "react";

/** Icon shape shared by Lucide icons and the small custom brand marks. */
export type NavIcon = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean;
  strokeWidth?: number;
}>;

export interface NavItem {
  label: string;
  href: string;
  icon: NavIcon;
  /** Path(s) used to decide whether the row is active; omit for action rows. */
  activeMatch?: string | string[];
}
