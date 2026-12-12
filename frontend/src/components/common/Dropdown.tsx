"use client";

import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";

import { cn } from "@/lib/cn";
import { useClickOutside } from "@/hooks/useClickOutside";

export interface DropdownItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  onSelect?: () => void;
  disabled?: boolean;
  danger?: boolean;
  /** Draws a divider above this item. */
  separatorBefore?: boolean;
}

/** Props handed to the render function that produces the menu trigger. */
export interface DropdownTriggerProps {
  ref: Ref<HTMLButtonElement>;
  onClick: () => void;
  "aria-expanded": boolean;
  "aria-haspopup": "menu";
  "aria-controls": string;
  /** Reflects menu state so triggers can animate their caret. */
  open: boolean;
}

export interface DropdownProps {
  /** Render prop for the element that toggles the menu (usually a button). */
  trigger: (props: DropdownTriggerProps) => ReactNode;
  items: DropdownItem[];
  align?: "start" | "end";
  width?: number;
  /** Optional pinned content, e.g. the signed-in user footer. */
  footer?: ReactNode;
  className?: string;
}

/**
 * Lightweight menu built on the shared click-outside hook.
 * Used for the top-bar notification and profile menus.
 */
export function Dropdown({
  trigger,
  items,
  align = "end",
  width = 224,
  footer,
  className,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const close = useCallback(() => setOpen(false), []);
  useClickOutside(containerRef, close, open);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  return (
    <div ref={containerRef} className={cn("relative inline-flex", className)}>
      {trigger({
        ref: triggerRef,
        onClick: () => setOpen((value) => !value),
        "aria-expanded": open,
        "aria-haspopup": "menu",
        "aria-controls": menuId,
        open,
      })}

      {open ? (
        <div
          id={menuId}
          role="menu"
          style={{ width }}
          className={cn(
            "absolute top-full z-50 mt-1.5 overflow-hidden rounded-lg border border-line bg-overlay p-1 shadow-2xl shadow-black/40",
            "app-pop",
            align === "end" ? "right-0" : "left-0",
          )}
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id}>
                {item.separatorBefore ? (
                  <div className="my-1 h-px bg-line" role="separator" />
                ) : null}
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    close();
                    item.onSelect?.();
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors",
                    "disabled:cursor-not-allowed disabled:opacity-40",
                    item.danger
                      ? "text-danger hover:bg-danger/10"
                      : "text-ink-dim hover:bg-white/[0.06] hover:text-ink",
                  )}
                >
                  {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden /> : null}
                  <span className="truncate">{item.label}</span>
                </button>
              </div>
            );
          })}
          {footer ? (
            <div className="mt-1 border-t border-line pt-1">{footer}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Small chevron hint rendered inside custom triggers. */
export function DropdownCaret({ open }: { open: boolean }) {
  return (
    <ChevronDown
      className={cn(
        "h-3.5 w-3.5 text-ink-faint transition-transform duration-150",
        open && "rotate-180",
      )}
      aria-hidden
    />
  );
}

export default Dropdown;
