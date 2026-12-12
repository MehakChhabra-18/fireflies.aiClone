import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { EmptyState } from "@/components/common/EmptyState";

export interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

/**
 * Shared shell for routes that are reserved in the navigation but intentionally
 * not implemented (Notebook, Tasks, Analytics, Integrations).
 */
export function PagePlaceholder({ title, description, icon: Icon }: PagePlaceholderProps) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-6 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-accent-ink">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
            <Badge tone="neutral">Not in this build</Badge>
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-faint">{description}</p>
        </div>
      </header>

      <EmptyState
        icon={Icon}
        title={`${title} isn't built yet`}
        description="This route is reserved in the navigation so the shell stays complete. It is intentionally shown as a placeholder rather than a working feature."
      />
    </div>
  );
}

export default PagePlaceholder;
