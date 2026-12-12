"use client";

import { cn } from "@/lib/cn";
import { Loader2 } from "lucide-react";

export interface SpinnerProps {
  className?: string;
  /** Accessible label; omit for purely decorative spinners. */
  label?: string;
}

export function Spinner({ className, label }: SpinnerProps) {
  return (
    <Loader2
      role={label ? "status" : undefined}
      aria-label={label}
      className={cn("h-4 w-4 animate-spin text-ink-faint", className)}
      aria-hidden={label ? undefined : true}
    />
  );
}

export default Spinner;
