import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export interface SectionHeadingProps {
  /** Optional heading id so sections can be referenced by `aria-labelledby`. */
  id?: string;
  title: string;
  description?: string;
  /** Right-aligned action, e.g. a "View all" link. */
  action?: ReactNode;
  className?: string;
}

/** Consistent heading used above every content section. */
export function SectionHeading({ id, title, description, action, className }: SectionHeadingProps) {
  return (
    <div className={cn("flex items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 id={id} className="text-[15px] font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-[13px] text-ink-faint">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export default SectionHeading;
