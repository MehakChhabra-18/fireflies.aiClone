import { cn } from "@/lib/cn";
import type { NavIcon } from "@/types/nav";

export interface AssistantPillProps {
  icon: NavIcon;
  title: string;
  /** Brand marks render without the gradient tile. */
  brand?: boolean;
  className?: string;
}

/** Centered module badge used at the top of the assistant screens. */
export function AssistantPill({ icon: Icon, title, brand = false, className }: AssistantPillProps) {
  return (
    <div
      className={cn(
        "mx-auto flex h-[42px] w-fit items-center gap-2.5 rounded-full border border-line bg-elevated px-4",
        "shadow-[0_8px_24px_rgba(0,0,0,0.18)]",
        className,
      )}
    >
      {brand ? (
        <Icon className="h-5 w-5" aria-hidden />
      ) : (
        <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[linear-gradient(145deg,#7c3aed,#3b2a86)] text-white">
          <Icon className="h-[17px] w-[17px]" aria-hidden />
        </span>
      )}
      <span className="text-[15px] font-medium text-ink">{title}</span>
    </div>
  );
}

export default AssistantPill;
